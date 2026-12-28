'use client'

import { ConfigNiveis } from '@/components/niveis/ConfigNiveis'

export default function AdminNiveis() {
  return (
    <>
      <div className="mb-2 px-1">
        <h2 className="font-title text-[18px] font-semibold">Níveis e bonificações</h2>
        <p className="mt-1 text-[13px] text-dim">Quantos contratos levam a cada nível e quanto cada um paga. Mudanças valem para os próximos fechamentos.</p>
      </div>
      <ConfigNiveis podeEditar titulo={false} />
    </>
  )
}
