import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import './globals.css'
import { LojaProvider } from '@/lib/loja'
import { AvisosProvider } from '@/components/ds/Avisos'

// As fontes ficam no projeto: em 28/12/2026 o Google mudou o endereço dos arquivos e o build com next/font/google quebrou.
const montserrat = localFont({ src: '../fontes/montserrat-latin-wght-normal.woff2', weight: '100 900', variable: '--font-montserrat', display: 'swap' })
// Só para o "CONNECT" da logo (serifa romana, como a referência do Raul; o 600 não some no escuro).
const cinzel = localFont({ src: '../fontes/cinzel-latin-600-normal.woff2', weight: '600', variable: '--font-cinzel', display: 'swap' })

export const metadata: Metadata = {
  title: 'RC Connect · Programa de Parceiros',
  description: 'RC Connect, o programa de parceiros do Raul Carvalho Consórcios',
}

export const viewport: Viewport = { themeColor: '#09090A', width: 'device-width', initialScale: 1 }

// Escuro é o padrão (gosto do Raul); o claro fica salvo se a pessoa escolher. A chave mudou no RC Connect (12/12)
// para a escolha antiga de claro, da versão vermelha, não valer mais.
const temaInicial = `try{if(localStorage.getItem('rc-connect-tema')!=='light')document.documentElement.classList.add('dark')}catch(e){document.documentElement.classList.add('dark')}`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning className={`${montserrat.variable} ${cinzel.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: temaInicial }} />
      </head>
      <body>
        <AvisosProvider>
          <LojaProvider>{children}</LojaProvider>
        </AvisosProvider>
      </body>
    </html>
  )
}
