import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
export const rooms = sqliteTable("rooms",{
 id:text("id").primaryKey(), invite:text("invite").unique(), host:text("host").notNull(), guest:text("guest"),
 rev:integer("rev").notNull(), expires:integer("expires").notNull(), state:text("state").notNull()
},t=>[index("expiry").on(t.expires)]);
export const quotas = sqliteTable("quotas",{slot:text("slot").primaryKey(), count:integer("count").notNull(), until:integer("until").notNull()},t=>[index("until").on(t.until)]);
