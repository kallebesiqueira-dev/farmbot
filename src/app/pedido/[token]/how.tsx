'use client'
import { useState } from 'react'

export function How({ t, fee }: { t: { how: string; pickup: string; delivery: string; address: string; none: string }; fee: string | null }) {
  const [how, setHow] = useState('pickup')
  if (!fee) return <><input type="hidden" name="how" value="pickup" /><p>{t.none}</p></>
  return (
    <><fieldset className="pick"><legend>{t.how}</legend><label><input type="radio" name="how" value="pickup" checked={how === 'pickup'} onChange={() => setHow('pickup')} />{t.pickup}</label><label><input type="radio" name="how" value="delivery" checked={how === 'delivery'} onChange={() => setHow('delivery')} />{t.delivery} + {fee}</label></fieldset>
      {how === 'delivery' && <label>{t.address}<input name="address" required minLength={8} maxLength={200} autoComplete="street-address" /></label>}</>
  )
}
