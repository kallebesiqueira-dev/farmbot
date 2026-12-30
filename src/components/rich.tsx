/** WhatsApp style: *bold*. Anything else stays plain text. */
export const Rich = ({ text }: { text: string }) => text.split(/(\*[^*\n]+\*)/g).map((part, i) => (/^\*[^*]+\*$/.test(part) ? <b key={i}>{part.slice(1, -1)}</b> : part))
