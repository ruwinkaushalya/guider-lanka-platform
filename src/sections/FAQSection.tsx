import { motion } from 'framer-motion';
import { ScrollReveal } from '@/components/ScrollReveal';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

const faqs = [
  {
    q: 'How do I register as a tour guide?',
    a: 'Fill out the guide registration form with your NIC, license number, languages, specializations, and district. After submission, an admin will review and approve your account within 1-2 business days.',
  },
  {
    q: 'How do I register as a travel agency?',
    a: 'Complete the agency registration with your business registration number and contact details. Admin approval is required before you can post tour requirements.',
  },
  {
    q: 'How does the guide matching work?',
    a: 'Our algorithm filters guides by availability, language, specialization, and district, then ranks them by lowest total jobs completed to ensure fair distribution.',
  },
  {
    q: 'Can a guide refuse an allocated job?',
    a: 'Yes. Guides receive a notification and can either accept or reject a job. If rejected, the agency is notified and can select another matched guide.',
  },
  {
    q: 'How is fairness ensured?',
    a: 'Guides with fewer completed jobs are ranked higher in the matching results, ensuring equal job opportunities for all registered guides.',
  },
  {
    q: 'What happens after a tour is completed?',
    a: 'The agency marks the tour as completed, the allocation status updates, and the guide total completed jobs count increases automatically.',
  },
];

export function FAQSection() {
  return (
    <section id="faq" className="py-16 lg:py-24 bg-transparent">
      <div className="max-w-3xl mx-auto px-4">
        <ScrollReveal>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-12"
        >
          <h2 className="font-heading text-3xl lg:text-4xl font-bold text-white mb-4 drop-shadow-lg">
            Frequently Asked Questions
          </h2>
          <div className="w-16 h-1 bg-accent mx-auto rounded-full" />
        </motion.div>

        <Accordion type="single" collapsible className="space-y-3">
          {faqs.map((faq, i) => (
            <AccordionItem
              key={i}
              value={`faq-${i}`}
              className="bg-white/90 backdrop-blur-lg rounded-lg border border-white/30 px-4 data-[state=open]:shadow-soft"
            >
              <AccordionTrigger className="text-left font-heading font-medium text-dark text-sm py-4 hover:no-underline">
                {faq.q}
              </AccordionTrigger>
              <AccordionContent className="text-neutral text-sm pb-4 leading-relaxed">
                {faq.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        </ScrollReveal>
      </div>
    </section>
  );
}
