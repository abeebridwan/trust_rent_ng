import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export default function FAQsPage() {
  const faqSections = [
    {
      title: "For Landlords",
      faqs: [
        {
          question: "What is Vetarent?",
          answer:
            "Vetarent is a new rental platform for Nigeria designed to create a safe and trustworthy community for both landlords and tenants. Our core mission is to eliminate rental fraud and uncertainty by verifying the identity of every user and the legitimacy of every property. We are a product of Unique Moehly Multi Concepts Ltd.",
        },
        {
          question: "Why do I need to be verified?",
          answer:
            "Our mandatory verification process is the foundation of our platform's trust. By verifying your identity and your right to list a property, you are awarded a \"Verified Landlord\" badge. This badge signals to tenants that you are a legitimate, trustworthy property owner, which helps you attract higher-quality applicants and rent your property faster.",
        },
        {
          question: "What documents are required for property verification?",
          answer:
            "To verify your right to rent, we typically require clear photos of two types of documents: 1) A proof of ownership document, such as a Certificate of Occupancy (C of O) or Deed of Assignment, and 2) A recent utility bill for the property to confirm the address. All documents are handled securely and are used for verification purposes only.",
        },
        {
          question: "Is my exact property address shown to the public?",
          answer:
            "No. We take your privacy very seriously. On the public listing, we only show a general area on a map (a privacy circle). The full, exact address is only revealed automatically through our secure messaging system to a tenant after you have reviewed their application and approved it.",
        },
        {
          question: "How does the Listing Fee work?",
          answer:
            "For our launch, we are charging a small, one-time Listing Fee to publish a property. You only pay this fee after you have been successfully verified and are ready to make your listing go live. This fee helps us maintain a community of serious, committed landlords.",
        },
        {
          question: "Why are my photos watermarked?",
          answer:
            "Our system automatically adds a subtle, secure watermark to all property photos. This is a free security feature we provide to protect your intellectual property. It prevents scammers from stealing your high-quality photos and using them to create fraudulent listings on other websites.",
        },
        {
          question: "What happens if my verification is rejected?",
          answer:
            "If there is an issue with your submitted documents (e.g., a blurry photo), we will not issue a hard rejection. Instead, your status will be set to \"Needs Correction,\" and our team will send you a clear message explaining exactly what needs to be fixed. You can then re-upload the correct document and resubmit for review.",
        },
      ],
    },
    {
      title: "For Tenants",
      faqs: [
        {
          question: "What makes Vetarent different from other rental sites?",
          answer:
            "Trust and safety. Unlike other platforms where anyone can post a listing, every single landlord on Vetarent has passed an identity and property verification check. When you see a \"Verified Landlord\" badge, you can be confident that you are dealing with a legitimate property owner, which dramatically reduces your risk of encountering scams.",
        },
        {
          question: "Why do I need to verify my identity?",
          answer:
            "To build a two-way trusted community, we require all users, including tenants, to complete a one-time identity verification. This shows landlords that you are a real, serious applicant, which increases their confidence in you and improves your chances of having your application approved. Your \"Verified ID\" status is a mark of trust.",
        },
        {
          question: "What happens to my personal information during verification?",
          answer:
            "Your privacy and data security are our top priorities. The ID verification process is handled by our secure, third-party KYC provider. Your personal data is encrypted and is used solely for the purpose of confirming your identity. We will never share your sensitive ID information with landlords.",
        },
        {
          question: "How do I apply for a property?",
          answer:
            "Once you have completed your own ID verification, you can apply for any property with a few clicks. Simply go to the property's page and click the \"Apply Now\" button. You will be prompted to upload any supporting documents the landlord requires, such as a letter of employment.",
        },
        {
          question: "How do I contact a landlord?",
          answer:
            "To protect the privacy of both parties, direct communication is only enabled after a landlord has reviewed your application and approved it. Once approved, a secure, private chat window will open between you and the landlord, allowing you to discuss next steps, like scheduling an inspection.",
        },
        {
          question: "Is Vetarent a real estate agent?",
          answer:
            "No, Vetarent is a technology platform that connects verified landlords and verified tenants. We are not agents or brokers. All tenancy agreements and negotiations are conducted directly between the tenant and the landlord. Our role is to provide the secure and trusted environment for that connection to happen.",
        },
      ],
    },
  ];

  return (
    <section className="py-8 md:py-12">
      <div className="mx-auto px-4 w-full max-w-4xl space-y-14 md:space-y-16">
        {faqSections.map((section, sectionIndex) => (
          <div key={section.title} className="space-y-4">
            <h2 className="text-xl md:text-2xl font-bold text-foreground">
              {section.title}
            </h2>
            <Accordion type="single" collapsible className="w-full space-y-4">
              {section.faqs.map((faq, index) => (
                <AccordionItem
                  key={`${section.title}-${index}`}
                  value={`section-${sectionIndex}-item-${index}`}
                  className="border border-border rounded-none px-6 bg-card"
                >
                  <AccordionTrigger className="text-left font-semibold md:font-bold text-foreground text-[14px] md:text-lg hover:no-underline py-4 md:py-8">
                    {faq.question}
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground md:text-black font-medium pb-6 text-xs md:text-base leading-relaxed">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        ))}
      </div>
    </section>
  );
}
