import type { Load } from "hamur/app";

export const load = (async ({ parent }) => ({ child: `${(await parent<{ parent: string }>()).parent}C` })) satisfies Load;
