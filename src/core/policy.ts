import type { Channel, Country, Kind } from './types'

/**
 * What the assistant may do with each kind of product.
 *  sell        recommend, compare, suggest what goes with it, take the order
 *  inform      answer about it and take the order, but never push it
 *  pharmacist  never offered nor sold: a person takes over
 */
export type Stance = 'sell' | 'inform' | 'pharmacist'

export function stance(kind: Kind, country: Country): Stance {
  switch (kind) {
    case 'beauty':
    case 'hygiene':
    case 'supplement':
      return 'sell'
    case 'otc':
      // WhatsApp lets businesses talk about over-the-counter medicines only in listed countries.
      // Brazil is one of them, Italy is not. https://business.whatsapp.com/policy
      return country === 'br' ? 'inform' : 'pharmacist'
    // Not allowed on WhatsApp anywhere.
    case 'prescription':
    case 'device':
    // Formula, bottles and pacifiers: advertising them is restricted by law in both countries.
    case 'infant':
      return 'pharmacist'
  }
}

/** Medicines never come up as "take this too". */
export const canSuggest = (kind: Kind, country: Country): boolean => stance(kind, country) === 'sell'

/** Orders are real only on WhatsApp. */
export const isLive = (channel: Channel): boolean => channel === 'whatsapp'
