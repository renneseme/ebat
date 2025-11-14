import { defineStore } from 'pinia'
import { listen } from '@tauri-apps/api/event'
import { getDb } from '@/services/db'

export const useQueueStore = defineStore('queue', {
  state: () => ({
    currentBatchId: 0,
    jobs: [] as Array<any>,
    listening: false
  }),
  actions: {
    async loadLatestBatch() {
      const db = await getDb()
      const batch = await db.select<{ id: number }[]>('SELECT id FROM mail_batch ORDER BY id DESC LIMIT 1')
      const bid = batch[0]?.id || 0
      this.currentBatchId = bid
      if (bid) {
        this.jobs = await db.select<any[]>('SELECT * FROM mail_job WHERE batch_id = $1 ORDER BY id ASC', [bid])
      }
      if (!this.listening) {
        this.listening = true
        await listen('mail:job_update', async (evt) => {
          const payload = evt.payload as any
          const idx = Number(payload?.index ?? -1)
          const status = String(payload?.status || '')
          const error = String(payload?.error || '')
          if (idx >= 0 && this.jobs[idx]) {
            const jobId = this.jobs[idx].id
            const db = await getDb()
            const sentAt = status === 'sent' ? new Date().toISOString() : null
            await db.execute('UPDATE mail_job SET status = $1, error_msg = $2, sent_at = $3 WHERE id = $4', [status, error, sentAt, jobId])
            this.jobs[idx].status = status
            this.jobs[idx].error_msg = error
            this.jobs[idx].sent_at = sentAt
          }
        })
      }
    }
  }
})