import { defineStore } from 'pinia'
import { listen } from '@tauri-apps/api/event'
import { getDb } from '../services/db'

export const useQueueStore = defineStore('queue', {
  state: () => ({
    currentBatchId: 0,
    jobs: [] as Array<any>,
    listening: false,
    syncInProgress: false,
    lastSyncTime: null as string | null,
    batchProgress: {
      total: 0,
      sent: 0,
      failed: 0,
      queued: 0
    },
    syncInterval: null as number | null
  }),
  
  getters: {
    getProgressPercentage: (state) => {
      const total = state.batchProgress.total
      if (total === 0) return 0
      return Math.round(((state.batchProgress.sent + state.batchProgress.failed) / total) * 100)
    },
    
    getStatusStats: (state) => {
      const stats = {
        total: state.jobs.length,
        queued: 0,
        sending: 0,
        sent: 0,
        failed: 0
      }
      
      state.jobs.forEach(job => {
        switch (job.status) {
          case 'queued':
            stats.queued++
            break
          case 'sending':
            stats.sending++
            break
          case 'sent':
            stats.sent++
            break
          case 'failed':
            stats.failed++
            break
        }
      })
      
      return stats
    }
  },

  actions: {
    /**
     * 初始化队列状态管理
     * 加载最新批次并启动定期同步
     */
    async initialize() {
      await this.loadLatestBatch()
      this.startPeriodicSync()
    },

    /**
     * 加载最新批次数据
     */
    async loadLatestBatch() {
      try {
        this.syncInProgress = true
        const db = await getDb()
        const batch = await db.select<{ id: number }[]>('SELECT id FROM mail_batch ORDER BY id DESC LIMIT 1')
        const bid = batch[0]?.id || 0
        this.currentBatchId = bid
        
        if (bid) {
          this.jobs = await db.select<any[]>('SELECT * FROM mail_job WHERE batch_id = $1 ORDER BY id ASC', [bid])
          this.updateBatchProgress()
        } else {
          this.jobs = []
          this.resetBatchProgress()
        }
        
        this.lastSyncTime = new Date().toISOString()
        await this.ensureEventListeners()
      } catch (error) {
        console.error('加载最新批次失败:', error)
        throw error
      } finally {
        this.syncInProgress = false
      }
    },

    /**
     * 确保事件监听器已建立
     */
    async ensureEventListeners() {
      if (!this.listening) {
        this.listening = true
        await this.setupEventListeners()
      }
    },

    /**
     * 设置事件监听器
     */
    async setupEventListeners() {
      try {
        // 监听任务状态更新事件
        await listen('mail:job_update', async (evt) => {
          const payload = evt.payload as any
          await this.handleJobUpdate(payload)
        })

        // 监听批次开始事件
        await listen('mail:batch_started', async (evt) => {
          console.log('批次开始:', evt.payload)
        })

        // 监听批次完成事件
        await listen('mail:batch_complete', async (evt) => {
          console.log('批次完成:', evt.payload)
          await this.loadLatestBatch()
        })
      } catch (error) {
        console.error('设置事件监听器失败:', error)
        // 延迟重试
        setTimeout(() => {
          this.listening = false
          this.ensureEventListeners()
        }, 5000)
      }
    },

    /**
     * 处理任务状态更新
     */
    async handleJobUpdate(payload: any) {
      const idx = Number(payload?.index ?? -1)
      const status = String(payload?.status || '')
      const error = String(payload?.error || '')
      const jobId = Number(payload?.job_id ?? 0)
      
      if (idx >= 0 && this.jobs[idx]) {
        const jobId = this.jobs[idx].id
        const db = await getDb()
        const sentAt = status === 'sent' ? new Date().toISOString() : null
        
        try {
          await db.execute('UPDATE mail_job SET status = $1, error_msg = $2, sent_at = $3 WHERE id = $4', 
            [status, error, sentAt, jobId])
          
          this.jobs[idx].status = status
          this.jobs[idx].error_msg = error
          this.jobs[idx].sent_at = sentAt
          
          this.updateBatchProgress()
        } catch (error) {
          console.error('更新任务状态失败:', error)
        }
      }
    },

    /**
     * 更新批次进度统计
     */
    updateBatchProgress() {
      const progress = {
        total: this.jobs.length,
        sent: 0,
        failed: 0,
        queued: 0
      }
      
      this.jobs.forEach(job => {
        switch (job.status) {
          case 'sent':
            progress.sent++
            break
          case 'failed':
            progress.failed++
            break
          case 'queued':
          case 'sending':
            progress.queued++
            break
        }
      })
      
      this.batchProgress = progress
    },

    /**
     * 重置批次进度
     */
    resetBatchProgress() {
      this.batchProgress = {
        total: 0,
        sent: 0,
        failed: 0,
        queued: 0
      }
    },

    /**
     * 启动定期同步
     */
    startPeriodicSync() {
      this.stopPeriodicSync()
      this.syncInterval = window.setInterval(async () => {
        if (!this.syncInProgress) {
          await this.forceResync()
        }
      }, 30000) // 每30秒同步一次
    },

    /**
     * 停止定期同步
     */
    stopPeriodicSync() {
      if (this.syncInterval) {
        clearInterval(this.syncInterval)
        this.syncInterval = null
      }
    },

    /**
     * 强制同步数据库状态
     */
    async forceResync() {
      if (this.syncInProgress) return
      
      try {
        this.syncInProgress = true
        const db = await getDb()
        
        if (this.currentBatchId) {
          const dbJobs = await db.select<any[]>('SELECT * FROM mail_job WHERE batch_id = $1 ORDER BY id ASC', [this.currentBatchId])
          
          // 深度比较，检查是否有状态变化
          const currentJobsStr = JSON.stringify(this.jobs.map(job => ({ id: job.id, status: job.status, error_msg: job.error_msg, sent_at: job.sent_at })))
          const dbJobsStr = JSON.stringify(dbJobs.map(job => ({ id: job.id, status: job.status, error_msg: job.error_msg, sent_at: job.sent_at })))
          
          if (currentJobsStr !== dbJobsStr) {
            this.jobs = dbJobs
            this.updateBatchProgress()
          }
        }
        
        this.lastSyncTime = new Date().toISOString()
      } catch (error) {
        console.error('强制同步失败:', error)
      } finally {
        this.syncInProgress = false
      }
    },

    /**
     * 清理资源
     */
    cleanup() {
      this.stopPeriodicSync()
    }
  }
})