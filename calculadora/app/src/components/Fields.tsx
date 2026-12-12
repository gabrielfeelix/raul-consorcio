import { useEffect, useId, useRef, useState } from 'react';
import { lerNumero } from '../lib/format';

const fmt = (v: number, casas: number) =>
  new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 0, maximumFractionDigits: casas }).format(v);

interface NumberFieldProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  prefix?: string;
  suffix?: string;
  casas?: number;
  min?: number;
  max?: number;
  hint?: string;
  size?: 'lg' | 'sm';
}

export function NumberField({ label, value, onChange, prefix, suffix, casas = 0, min = 0, max = Infinity, hint, size = 'sm' }: NumberFieldProps) {
  const id = useId();
  const [texto, setTexto] = useState(fmt(value, casas));
  const [foco, setFoco] = useState(false);

  useEffect(() => {
    if (!foco) setTexto(fmt(value, casas));
  }, [value, casas, foco]);

  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  // Digitando "60", o 6 não pode virar contemplação no mês 6 por um instante: o valor só entra depois de uma
  // pausa de 700 ms, no Enter ou ao sair do campo.
  const espera = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(espera.current), []);
  const aplicar = (t: string) => {
    window.clearTimeout(espera.current);
    const n = lerNumero(t);
    const final = n === null ? value : clamp(n);
    if (final !== value) onChange(final);
    return final;
  };

  return (
    <label className={`field field--${size}`} htmlFor={id}>
      <span className="field__label">{label}</span>
      <span className="field__box">
        {prefix && <span className="field__affix">{prefix}</span>}
        <input
          id={id}
          className="field__input"
          inputMode="decimal"
          autoComplete="off"
          value={texto}
          style={size === 'lg' ? { width: `${Math.max(2, texto.length) + 0.2}ch`, flex: 'none' } : undefined}
          onFocus={(e) => {
            setFoco(true);
            requestAnimationFrame(() => e.target.select());
          }}
          onChange={(e) => {
            const t = e.target.value;
            setTexto(t);
            window.clearTimeout(espera.current);
            espera.current = window.setTimeout(() => {
              const n = lerNumero(t);
              if (n !== null && n >= min && n <= max && n !== value) onChange(n);
            }, 700);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') setTexto(fmt(aplicar(texto), casas));
          }}
          onBlur={() => {
            setFoco(false);
            setTexto(fmt(aplicar(texto), casas));
          }}
        />
        {suffix && <span className="field__affix field__affix--suffix">{suffix}</span>}
      </span>
      {hint && <span className="field__hint">{hint}</span>}
    </label>
  );
}

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  hint?: string;
}

export function Toggle({ label, checked, onChange, hint }: ToggleProps) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="toggle" onClick={() => onChange(!checked)}>
      <span className="toggle__track" aria-hidden="true">
        <span className="toggle__knob" />
      </span>
      <span className="toggle__text">
        <span className="toggle__label">{label}</span>
        {hint && <span className="toggle__hint">{hint}</span>}
      </span>
    </button>
  );
}
