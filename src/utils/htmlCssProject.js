import JSZip from 'jszip'

function injectIntoDocument(html, injection) {
  const source = typeof html === 'string' ? html : ''
  const extra = injection || ''

  if (!source.trim()) {
    return `<!DOCTYPE html>
<html>
<head>
${extra}
</head>
<body></body>
</html>`
  }

  if (/<\/head>/i.test(source)) {
    return source.replace(/<\/head>/i, `${extra}\n</head>`)
  }

  if (/<body[^>]*>/i.test(source)) {
    return source.replace(/<body[^>]*>/i, match => `${match}\n${extra}`)
  }

  if (/<html[^>]*>/i.test(source)) {
    return source.replace(/<html[^>]*>/i, match => `${match}\n<head>\n${extra}\n</head>`)
  }

  return `<!DOCTYPE html>
<html>
<head>
${extra}
</head>
<body>
${source}
</body>
</html>`
}

export function buildPreviewDocument(htmlCode = '', cssCode = '') {
  const styleBlock = cssCode ? `<style>\n${cssCode}\n</style>` : ''
  return injectIntoDocument(htmlCode, styleBlock)
}

export function buildZipHtml(htmlCode = '') {
  return injectIntoDocument(htmlCode, '<link rel="stylesheet" href="style.css">')
}

export async function downloadProjectZip({ htmlCode = '', cssCode = '', filenameBase = 'project' }) {
  const zip = new JSZip()
  zip.file('index.html', buildZipHtml(htmlCode))
  zip.file('style.css', cssCode || '')

  const blob = await zip.generateAsync({ type: 'blob' })
  const safeBase = (filenameBase || 'project').replace(/[^\w.-]+/g, '-').toLowerCase()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${safeBase}.zip`
  a.click()
  URL.revokeObjectURL(url)
}
