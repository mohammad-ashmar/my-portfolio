/*
 * Project inquiry form. It posts to Web3Forms from the browser, which is how the service is meant to be
 * used, and only reports success once the service has confirmed it.
 */

const ENDPOINT = 'https://api.web3forms.com/submit';
/** Web3Forms' own hCaptcha key, shared by every free plan. */
const CAPTCHA_KEY = '50b2fe65-b00b-4b9e-ad62-3ba471098be2';
const CAPTCHA_SCRIPT = 'https://js.hcaptcha.com/1/api.js?render=explicit&recaptchacompat=off&onload=inquiryCaptcha';
const TIMEOUT = 20_000;
const COOLDOWN = 60_000;
const SENT_AT = 'inquiry-sent-at';

const SAID = {
  type: ['Choose a project type.', 'اختر نوع المشروع.'],
  message: ['Describe your project in a sentence or two.', 'صف مشروعك في جملة أو جملتين.'],
  name: ['Enter your full name.', 'اكتب اسمك الكامل.'],
  email: ['Enter your email address.', 'اكتب بريدك الإلكتروني.'],
  emailFormat: [
    'Enter a complete email address, such as name@example.com.',
    'اكتب عنوان بريد كاملاً، مثل <bdi dir="ltr">name@example.com</bdi>.',
  ],
  captcha: ['Complete the spam check above.', 'أكمل التحقّق أعلاه.'],
  captchaBlocked: [
    'The spam check could not load, so the form can’t be sent. Check your connection or ad blocker, then try again.',
    'تعذّر تحميل التحقّق، فلا يمكن إرسال النموذج. تحقّق من الاتصال أو من مانع الإعلانات ثم حاول مجدداً.',
  ],
  check: ['Not sent yet. Check the marked answers.', 'لم يُرسل بعد. راجع الإجابات المشار إليها.'],
  sending: ['Sending your inquiry.', 'جارٍ إرسال طلبك.'],
  unset: [
    'Not sent. This form is not connected yet.',
    'لم يُرسل. هذا النموذج غير موصول بعد.',
  ],
  wait: [
    'Your last inquiry was sent less than a minute ago. Wait a moment before sending another.',
    'أُرسل طلبك السابق قبل أقلّ من دقيقة. انتظر قليلاً قبل إرسال طلب آخر.',
  ],
  busy: [
    'Not sent. Too many inquiries came from your connection. Try again in an hour.',
    'لم يُرسل. وصلت طلبات كثيرة من اتصالك. حاول مجدداً بعد ساعة.',
  ],
  refused: [
    'Not sent. The form service did not accept it. Your answers are still here, so you can try again.',
    'لم يُرسل. لم تقبله خدمة النماذج. إجاباتك ما زالت هنا ويمكنك المحاولة مجدداً.',
  ],
  unknown: [
    'I can’t confirm that this was sent. Check your connection before trying again. Your answers are still here.',
    'لا يمكن تأكيد الإرسال. تحقّق من الاتصال قبل المحاولة مجدداً. إجاباتك ما زالت هنا.',
  ],
};

/** Writes a message in both languages, so the section's language switch carries it along. */
function say(el, key) {
  const [en, ar] = SAID[key] ?? ['', ''];
  Object.assign(el.dataset, { swap: '', en, ar });
  el.innerHTML = el.closest('[lang]').lang === 'ar' ? ar : en;
}

const memory = {
  get: () => {
    try {
      return Number(localStorage.getItem(SENT_AT));
    } catch {
      return 0;
    }
  },
  set: () => {
    try {
      localStorage.setItem(SENT_AT, Date.now());
    } catch {
      // Private browsing: the cooldown then only lasts as long as the page.
    }
  },
};

/** hCaptcha is fetched when someone starts answering, never for people who only read the page. */
function createCaptcha(box, section, { onToken, onBlocked }) {
  let id;
  let token = '';
  let state = 'idle';
  let blocked = false;

  const render = () => {
    const spot = document.createElement('div');
    box.replaceChildren(spot);
    id = window.hcaptcha.render(spot, {
      sitekey: CAPTCHA_KEY,
      hl: section.lang,
      size: box.clientWidth < 303 ? 'compact' : 'normal',
      callback: (value) => {
        token = value;
        onToken();
      },
      'expired-callback': () => (token = ''),
      'error-callback': () => (token = ''),
    });
  };
  const load = () => {
    if (state === 'loading' || state === 'ready') return;
    state = 'loading';
    window.inquiryCaptcha = () => {
      state = 'ready';
      blocked = false;
      render();
    };
    const script = document.createElement('script');
    script.src = CAPTCHA_SCRIPT;
    script.async = true;
    script.onerror = () => {
      state = 'idle'; // The next answer or attempt tries again.
      blocked = true;
      script.remove();
      onBlocked();
    };
    document.head.append(script);
  };
  // The widget speaks the section's language, unless it has been completed already.
  new MutationObserver(() => state === 'ready' && !token && render()).observe(section, { attributeFilter: ['lang'] });

  return {
    load,
    get token() {
      return token;
    },
    get blocked() {
      return blocked;
    },
    reset() {
      token = '';
      if (state === 'ready') window.hcaptcha.reset(id);
    },
  };
}

/** What the service answers, reduced to one of our messages. Anything unclear is never a success. */
async function send(answers) {
  let response;
  try {
    response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(answers),
      signal: AbortSignal.timeout(TIMEOUT),
    });
  } catch {
    return 'unknown';
  }
  const result = await response.json().catch(() => null);
  if (response.ok && result?.success === true) return 'sent';
  if (response.status === 429) return 'busy';
  return response.ok && !result ? 'unknown' : 'refused';
}

export function initInquiry() {
  const form = document.querySelector('[data-inquiry]');
  const section = form.closest('[lang]');
  const done = document.querySelector('[data-inquiry-done]');
  const status = form.querySelector('[data-inquiry-status]');
  const button = form.querySelector('[type="submit"]');
  const { access_key: key, type, message, name, email, botcheck } = form.elements;
  const ready = Boolean(key?.value);
  let sending = false;
  let lastSent = 0;

  form.noValidate = true;

  const rules = {
    type: () => (type.value ? '' : 'type'),
    message: () => (message.value.trim() ? '' : 'message'),
    name: () => (name.value.trim() ? '' : 'name'),
    email: () => {
      const value = email.value.trim();
      if (!value) return 'email';
      return email.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) ? 'emailFormat' : '';
    },
  };
  const holder = (field) => form.querySelector(`[data-field="${field}"]`);
  const check = (field) => {
    const problem = rules[field]();
    holder(field).setAttribute('aria-invalid', String(Boolean(problem)));
    say(document.getElementById(`inquiry-${field}-error`), problem);
    return !problem;
  };
  for (const field of Object.keys(rules)) {
    const recheck = () => holder(field).getAttribute('aria-invalid') === 'true' && check(field);
    holder(field).addEventListener('input', recheck);
  }

  // The description's placeholder asks about the kind of project that was chosen.
  const prompt = () => {
    const { dataset } = form.querySelector('[name="type"]:checked') ?? message;
    message.placeholder = section.lang === 'ar' ? dataset.promptAr : dataset.prompt;
  };
  form.addEventListener('change', prompt);
  form.addEventListener('reset', () => setTimeout(prompt));
  new MutationObserver(prompt).observe(section, { attributeFilter: ['lang'] });

  const captchaError = document.getElementById('inquiry-captcha-error');
  const captcha =
    ready &&
    createCaptcha(form.querySelector('[data-captcha]'), section, {
      onToken: () => say(captchaError, ''),
      onBlocked: () => say(captchaError, 'captchaBlocked'),
    });
  if (captcha) form.addEventListener('focusin', captcha.load);

  const setSending = (on) => {
    sending = on;
    form.toggleAttribute('data-sending', on);
    button.setAttribute('aria-disabled', String(on));
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;

    const wrong = Object.keys(rules).filter((field) => !check(field));
    if (captcha) say(captchaError, captcha.token ? '' : captcha.blocked ? 'captchaBlocked' : 'captcha');
    if (wrong.length) {
      say(status, 'check');
      const first = holder(wrong[0]);
      (first.querySelector('input') ?? first).focus();
      return;
    }
    if (!ready) return say(status, 'unset');
    if (Date.now() - Math.max(lastSent, memory.get()) < COOLDOWN) return say(status, 'wait');
    if (!captcha.token) {
      captcha.load();
      return say(status, 'check');
    }

    setSending(true);
    say(status, 'sending');
    const who = name.value.trim().replace(/\s+/g, ' ');
    const outcome = await send({
      access_key: key.value,
      subject: `New project inquiry: ${type.value}, from ${who}`,
      from_name: 'Portfolio inquiry form',
      name: who,
      email: email.value.trim(),
      'Project type': type.value,
      message: message.value.trim(),
      'Form language': section.lang === 'ar' ? 'Arabic' : 'English',
      botcheck: botcheck.checked,
      'h-captcha-response': captcha.token,
    });
    setSending(false);
    captcha.reset(); // A token only works once.
    if (outcome !== 'sent') return say(status, outcome);

    lastSent = Date.now();
    memory.set();
    say(status, '');
    done.querySelector('[data-inquiry-to]').textContent = email.value.trim();
    form.reset();
    form.hidden = true;
    done.hidden = false;
    done.querySelector('h3').focus();
  });

  done.querySelector('button').addEventListener('click', () => {
    done.hidden = true;
    form.hidden = false;
    form.querySelector('input[name="type"]').focus();
  });
}
