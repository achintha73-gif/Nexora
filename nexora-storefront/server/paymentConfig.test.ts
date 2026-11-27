import { describe, expect, it } from "vitest";
import { paymentConfig, socialLinks } from "../client/src/config/paymentConfig.js";

describe("NEXORA payment and social configuration", () => {
  it("preserves the exact supplied bank details", () => {
    expect(paymentConfig.bankDetails).toEqual([
      { bankName: "BANK OF CEYLON", accountName: "R.M.Y.K.B.MADAWALA", accountNumber: "90225327", branch: "KURUNEGALA BRANCH" },
      { bankName: "COMMERCIAL BANK", accountName: "R.M.Y.K.B.MADAWALA", accountNumber: "8011829146", branch: "KURUNEGALA BRANCH" },
    ]);
  });

  it("uses the supplied contact and social destinations", () => {
    expect(paymentConfig.whatsappNumber).toBe("94711697666");
    expect(socialLinks.map((link) => link.id)).toEqual(["facebook", "instagram", "whatsapp"]);
    expect(socialLinks.map((link) => link.href)).toEqual([
      "https://www.facebook.com/share/14kS3Nn81e7/?mibextid=wwXIfr",
      "https://www.instagram.com/nexoraaccessories.lk?igsh=MXJ4aXRoN251dHVlNQ%3D%3D&utm_source=qr",
      "https://wa.me/94711697666",
    ]);
  });
});
