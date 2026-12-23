import { defineHandler } from "hamur/server";
import { loadNested } from "../nested.ts";

export const loadNestedChild = defineHandler({
  method: "GET",
  async handler() {
    return { child: `${(await loadNested()).parent}C` };
  },
});
