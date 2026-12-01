import { defineHandler } from "hamur/server";
export const loadSecret = defineHandler({
  method: "GET",
  handler() {
    return { secret: "s3" };
  },
});
