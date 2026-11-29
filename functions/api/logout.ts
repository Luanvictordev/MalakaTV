import { sessionCookie } from "../../src/lib/authCore";
import { json } from "../../src/lib/pagesEnv";

export const onRequestPost = async () => json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
