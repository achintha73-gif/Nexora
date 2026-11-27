export {};

process.env.NODE_ENV = "development";
import("./_core/index").catch(error => {
  console.error("[Dev server] Failed to load:", error);
  process.exitCode = 1;
});
