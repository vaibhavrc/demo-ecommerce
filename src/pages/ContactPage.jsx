import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Phone } from 'lucide-react';

const INITIAL_FORM = {
  name: '',
  email: '',
  subject: '',
  message: '',
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ContactPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function validate() {
    const nextErrors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      nextErrors.name = 'Please enter your name.';
    }
    if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (!form.message.trim() || form.message.trim().length < 10) {
      nextErrors.message = 'Please include a short message (at least 10 characters).';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;
    setSubmitted(true);
  }

  function handleReset() {
    setForm(INITIAL_FORM);
    setErrors({});
    setSubmitted(false);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 animate-fade-in">
      <div className="border-b border-stone-200 pb-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone-500">Contact</p>
        <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight text-stone-950 sm:text-5xl">
          We would love to hear from you.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-600">
          Questions about sizing, stoneware care, custom orders, or press inquiries? Send us a note
          and our studio team will reply within one business day.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Studio information */}
        <div className="space-y-8 lg:col-span-5">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-stone-900">
              Bengaluru Studio
            </h2>
            <ul className="mt-4 space-y-4 text-sm text-stone-600">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" strokeWidth={1.6} />
                <span>
                  12th Main Road, HAL 2nd Stage,
                  <br />
                  Indiranagar, Bengaluru 560038
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-stone-500" strokeWidth={1.6} />
                <a
                  href="mailto:hello@korastudio.in"
                  className="transition-colors hover:text-stone-950"
                >
                  hello@korastudio.in
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-stone-500" strokeWidth={1.6} />
                <span>+91 80 4123 8910</span>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-stone-500" strokeWidth={1.6} />
                <span>
                  Tuesday – Sunday, 11:00 AM – 7:30 PM IST
                  <br />
                  Closed on Mondays
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-sm border border-stone-200 bg-stone-100/70 p-6">
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-stone-900">
              Demo Storefront Notice
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-stone-600">
              This contact form runs client-side validation and simulates message delivery locally.
              No external emails or backend requests are sent.
            </p>
          </div>
        </div>

        {/* Contact form */}
        <div className="lg:col-span-7">
          <div className="rounded-md border border-stone-200 bg-white p-6 sm:p-8">
            {submitted ? (
              <div className="py-10 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <CheckCircle2 className="h-6 w-6" strokeWidth={1.8} />
                </div>
                <h2 className="mt-4 font-serif text-3xl font-medium text-stone-950">
                  Message Sent
                </h2>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
                  Thank you, <span className="font-medium text-stone-900">{form.name}</span>. We
                  have recorded your inquiry in this demo and would typically respond to{' '}
                  <span className="font-medium text-stone-900">{form.email}</span> within 24 hours.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="mt-8 rounded-full border border-stone-300 bg-white px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-stone-900 transition-colors hover:border-stone-900"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium uppercase tracking-[0.12em] text-stone-700"
                    >
                      Name *
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={form.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      placeholder="Priya Nair"
                      className={`mt-1.5 w-full rounded-sm border bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-1 ${
                        errors.name
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                          : 'border-stone-300 focus:border-stone-900 focus:ring-stone-900'
                      }`}
                    />
                    {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
                  </div>

                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-xs font-medium uppercase tracking-[0.12em] text-stone-700"
                    >
                      Email *
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => handleChange('email', e.target.value)}
                      placeholder="priya@example.com"
                      className={`mt-1.5 w-full rounded-sm border bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-1 ${
                        errors.email
                          ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                          : 'border-stone-300 focus:border-stone-900 focus:ring-stone-900'
                      }`}
                    />
                    {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-stone-700"
                  >
                    Subject (Optional)
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    value={form.subject}
                    onChange={(e) => handleChange('subject', e.target.value)}
                    placeholder="Order inquiry, sizing help, or studio visit"
                    className="mt-1.5 w-full rounded-sm border border-stone-300 bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-stone-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-stone-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium uppercase tracking-[0.12em] text-stone-700"
                  >
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    rows={5}
                    value={form.message}
                    onChange={(e) => handleChange('message', e.target.value)}
                    placeholder="Tell us how we can help..."
                    className={`mt-1.5 w-full resize-y rounded-sm border bg-stone-50/40 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:bg-white focus:outline-none focus:ring-1 ${
                      errors.message
                        ? 'border-red-400 focus:border-red-500 focus:ring-red-400'
                        : 'border-stone-300 focus:border-stone-900 focus:ring-stone-900'
                    }`}
                  />
                  {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center rounded-full bg-stone-900 px-7 py-3.5 text-xs font-medium uppercase tracking-[0.16em] text-stone-50 transition-colors hover:bg-stone-800 sm:w-auto"
                >
                  Send Message
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
