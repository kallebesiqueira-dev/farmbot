// Marks a pharmacy as paid: node --env-file=.env scripts/activate.mjs owner@email.com 31
import postgres from 'postgres'

const [email, days] = process.argv.slice(2)
if (!process.env.DATABASE_URL || !email || !(Number(days) > 0)) { console.error('Usage: node --env-file=.env scripts/activate.mjs <owner email> <days>'); process.exit(1) }
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false })
const rows = await sql`
  update pharmacy set paid_until = greatest(coalesce(paid_until, now()), now()) + make_interval(days => ${Math.floor(Number(days))})
  from "user" where "user".id = pharmacy.owner_id and lower("user".email) = lower(${email}) returning pharmacy.name, paid_until`
console.log(rows.length ? `${rows[0].name}: paid until ${rows[0].paid_until.toISOString().slice(0, 10)}` : 'No pharmacy with this email.')
await sql.end()
