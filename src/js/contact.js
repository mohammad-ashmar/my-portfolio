async function copy(button, text) {
  const label = button.querySelector('span');
  const original = label.dataset.label || label.textContent;
  label.dataset.label = original;
  try {
    await navigator.clipboard.writeText(text);
    label.textContent = 'Copied';
  } catch {
    label.textContent = 'Select and copy it by hand';
  }
  setTimeout(() => (label.textContent = original), 2500);
}

export function initContact() {
  for (const button of document.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', () => copy(button, button.dataset.copy));
  }

  const form = document.querySelector('[data-form]');
  if (!form) return;

  const { name, business, message } = form.elements;
  const rules = [
    [name, 'Enter your name so I know who is writing.'],
    [message, 'Add a line or two about what you need.'],
  ];
  const status = form.querySelector('[role="status"]');
  const copyDraft = form.querySelector('[data-copy-draft]');
  let draft = '';

  const check = (input, text) => {
    const ok = input.value.trim() !== '';
    input.setAttribute('aria-invalid', String(!ok));
    document.getElementById(`${input.id}-error`).textContent = ok ? '' : text;
    return ok;
  };
  for (const [input, text] of rules) {
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') check(input, text);
    });
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const failed = rules.filter(([input, text]) => !check(input, text));
    if (failed.length) return failed[0][0].focus();

    const project = business.value.trim();
    const subject = `Website for ${project || name.value.trim()}`;
    draft = `${message.value.trim()}\n\n${name.value.trim()}${project ? `\n${project}` : ''}`;
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(draft)}`;

    copyDraft.hidden = false;
    status.textContent = 'Your email app should be open with the message. If nothing happened, copy it and send it yourself.';
  });
  copyDraft.addEventListener('click', () => copy(copyDraft, draft));
}
