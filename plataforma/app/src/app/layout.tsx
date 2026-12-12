import type { Metadata, Viewport } from 'next'
import { Cinzel, Montserrat } from 'next/font/google'
import './globals.css'
import { LojaProvider } from '@/lib/loja'
import { AvisosProvider } from '@/components/ds/Avisos'

const montserrat = Montserrat({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-montserrat', display: 'swap' })
// Só para o "CONNECT" da logo (serifa romana, como a referência do Raul; o 600 não some no escuro).
const cinzel = Cinzel({ subsets: ['latin'], weight: ['600'], variable: '--font-cinzel', display: 'swap' })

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
        <LojaProvider>
          <AvisosProvider>{children}</AvisosProvider>
        </LojaProvider>
      </body>
    </html>
  )
}
