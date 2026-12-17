export function downloadSvgAsPng(svgElement: SVGSVGElement | null, filename: string): void {
  if (!svgElement) return
  const serializer = new XMLSerializer()
  const svgStr = serializer.serializeToString(svgElement)
  const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(svgBlob)

  const img = new Image()
  img.onload = () => {
    const pad = 32
    const canvas = document.createElement('canvas')
    canvas.width = img.width + pad * 2
    canvas.height = img.height + pad * 2
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#FFFFFF'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.drawImage(img, pad, pad)
      const pngUrl = canvas.toDataURL('image/png')
      const a = document.createElement('a')
      a.href = pngUrl
      a.download = filename.endsWith('.png') ? filename : `${filename}.png`
      a.click()
    }
    URL.revokeObjectURL(url)
  }
  img.src = url
}
