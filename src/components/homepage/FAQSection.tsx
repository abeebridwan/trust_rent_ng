"use client";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import Link from "next/link";

const FAQSection = () => {
  const faqs = [
    {
      question: "What is Vetarent?",
      answer:
        "Vetarent is a new rental platform for Nigeria designed to create a safe and trustworthy community for both landlords and tenants. Our core mission is to eliminate rental fraud and uncertainty by verifying the identity of every user and the legitimacy of every property. We are a product of Unique Moehly Multi Concepts Ltd.",
    },
    {
      question: "Why do landlords need to be verified?",
      answer:
        "Our mandatory verification process is the foundation of our platform's trust. By verifying your identity and your right to list a property, you are awarded a \"Verified Landlord\" badge. This badge signals to tenants that you are a legitimate, trustworthy property owner, which helps you attract higher-quality applicants and rent your property faster.",
    },
    {
      question: "What makes Vetarent different from other rental sites?",
      answer:
        "Trust and safety. Unlike other platforms where anyone can post a listing, every single landlord on Vetarent has passed an identity and property verification check. When you see a \"Verified Landlord\" badge, you can be confident that you are dealing with a legitimate property owner, which dramatically reduces your risk of encountering scams.",
    },
    {
      question: "Is Vetarent a real estate agent?",
      answer:
        "No, Vetarent is a technology platform that connects verified landlords and verified tenants. We are not agents or brokers. All tenancy agreements and negotiations are conducted directly between the tenant and the landlord. Our role is to provide the secure and trusted environment for that connection to happen.",
    },
  ];

  return (
    <section className="bg-background py-16">
      <div className="grid md:grid-cols-[30%_1fr] gap-8 container mx-auto px-4">
        <div className="max-w-4xl">
          <div className="text-left md:mb-12">
            <h2 className="text-2xl md:text-4xl font-bold text-foreground md:mb-8 md:!leading-[50px]">
              Frequently Asked <br />
              Question (FAQ)
            </h2>
          </div>

          <div className="mt-12 hidden md:block">
            <Link 
              href="/faqs" >
              <Button
                className="bg-[#FF8F00] hover:bg-[#E68000] text-white font-semibold px-16 py-6 rounded-none shadow-[inset_4px_8px_8px_rgba(255,255,255,0.25),inset_-4px_-8px_8px_rgba(0,0,0,0.25)] transition-all duration-200 w-[200px]"
              >
              View All
              </Button>
            </Link>
          </div>
        </div>

        <div>
          <Accordion type="single" collapsible className="space-y-4">
            {faqs.map((faq, index) => (
              <AccordionItem 
                key={index} 
                value={`item-${index}`}
                className="border border-border rounded-none px-6 bg-card"
              >
                <AccordionTrigger 
                  className="text-left font-semibold md:font-bold text-foreground text-[14px] md:text-lg hover:no-underline py-4 md:py-8"
                >
                  {faq.question}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground md:text-black font-medium pb-6 text-xs md:text-base leading-relaxed">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <div className="mt-12 block md:hidden">
            <Link href="/faqs" >
              <Button
              className="bg-[#FF8F00] hover:bg-[#E68000] text-white font-semibold px-4 md:px-16 py-6 rounded-none shadow-[inset_4px_8px_8px_rgba(255,255,255,0.25),inset_-4px_-8px_8px_rgba(0,0,0,0.25)] transition-all duration-200 w-[140px]"
            >
             View All
             </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
