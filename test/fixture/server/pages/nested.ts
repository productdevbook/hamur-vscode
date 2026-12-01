import { defineHandler } from "hamur/server";
export const loadNested = defineHandler({
  method: "GET",
  handler() {
    return { parent: "P" };
  },
});
