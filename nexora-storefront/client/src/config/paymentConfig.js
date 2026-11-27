// NEXORA payment and social configuration.
// These values are the business details supplied by the owner.
export const paymentConfig = {
  whatsappNumber: "94711697666",
  whatsappDisplay: "0711697666",
  bankDetails: [
    {
      bankName: "BANK OF CEYLON",
      accountName: "R.M.Y.K.B.MADAWALA",
      accountNumber: "90225327",
      branch: "KURUNEGALA BRANCH",
    },
    {
      bankName: "COMMERCIAL BANK",
      accountName: "R.M.Y.K.B.MADAWALA",
      accountNumber: "8011829146",
      branch: "KURUNEGALA BRANCH",
    },
  ],
  maxPaymentSlipSizeMb: 5,
  acceptedPaymentSlipTypes: ["JPG", "JPEG", "PNG", "PDF"],
};

export const socialLinks = [
  {
    id: "facebook",
    label: "Facebook",
    href: "https://www.facebook.com/share/14kS3Nn81e7/?mibextid=wwXIfr",
  },
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/nexoraaccessories.lk?igsh=MXJ4aXRoN251dHVlNQ%3D%3D&utm_source=qr",
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    href: "https://wa.me/94711697666",
  },
];

export const paymentMethods = [
  {
    id: "cod",
    label: "Cash on Delivery",
    description: "Pay when your order is delivered.",
    icon: "truck",
  },
  {
    id: "bank",
    label: "Bank Transfer",
    description: "Transfer payment and share the slip through WhatsApp.",
    icon: "bank",
  },
  {
    id: "card",
    label: "Credit / Debit Card",
    description: "Pay securely online with PayHere.",
    icon: "card",
  },
];
