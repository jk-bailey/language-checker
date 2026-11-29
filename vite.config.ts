import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * 배포 주소. 직접 정하려면 SITE_URL 환경 변수에 https://... 로 넣는다.
 * Vercel에서는 자동으로 들어오는 대표 도메인(VERCEL_PROJECT_PRODUCTION_URL)을 쓴다.
 */
const siteUrl = (process.env.SITE_URL
  || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '')
).replace(/\/+$/, '')

/** 검색엔진용 파일과 태그: 주소가 필요한 canonical·og:url·og:image, robots.txt, sitemap.xml */
function seo(): Plugin {
  return {
    name: 'seo',
    transformIndexHtml(html) {
      const tags = siteUrl
        ? [
            `<link rel="canonical" href="${siteUrl}/">`,
            `<meta property="og:url" content="${siteUrl}/">`,
            `<meta property="og:image" content="${siteUrl}/og.png">`,
          ].join('\n')
        : '<meta property="og:image" content="/og.png">'
      return html.replace('<!--SITE_URL_TAGS-->', tags)
    },
    generateBundle() {
      const robots = ['User-agent: *', 'Allow: /', ...(siteUrl ? [`Sitemap: ${siteUrl}/sitemap.xml`] : [])].join('\n') + '\n'
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robots })
      if (siteUrl) {
        const today = new Date().toISOString().slice(0, 10)
        this.emitFile({
          type: 'asset',
          fileName: 'sitemap.xml',
          source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}/</loc><lastmod>${today}</lastmod></url>\n</urlset>\n`,
        })
      }
    },
  }
}

export default defineConfig({ plugins: [react(), seo()] })
