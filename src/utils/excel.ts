import * as XLSX from 'xlsx'

export function downloadTemplateXlsx() {
  const header = ['收件人地址', '邮件标题', '邮件正文', '附件', '抄送人地址', '备注']
  const example = ['a@demo.com; b@demo.com', '标题示例', '正文示例', 'D:/files/a.pdf; D:/folder', 'c@demo.com', '备注']
  const ws = XLSX.utils.aoa_to_sheet([header, example])
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, '模板')
  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' })
  const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = '邮件导入模板.xlsx'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export async function parseExcelFile(file: File) {
  const data = await file.arrayBuffer()
  const wb = XLSX.read(data)
  const sheet = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<any>(sheet, { defval: '' })
  return rows.map(r => ({
    recipient: r['收件人地址'] || '',
    subject: r['邮件标题'] || '',
    body: r['邮件正文'] || '',
    attachments: r['附件'] || '',
    cc: r['抄送人地址'] || '',
    remark: r['备注'] || ''
  }))
}