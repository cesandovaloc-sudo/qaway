document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // 1. MOBILE MENU TOGGLE
  // ==========================================
  const menuToggle = document.getElementById('menu-toggle');
  const navMenu = document.getElementById('nav-menu');
  const navLinks = document.querySelectorAll('.nav-link');

  if (menuToggle && navMenu) {
    menuToggle.addEventListener('click', () => {
      menuToggle.classList.toggle('open');
      navMenu.classList.toggle('open');
    });

    // Close menu when a link is clicked
    navLinks.forEach(link => {
      link.addEventListener('click', () => {
        menuToggle.classList.remove('open');
        navMenu.classList.remove('open');
      });
    });
  }

  // ==========================================
  // 2. STICKY HEADER & SCROLL SPY
  // ==========================================
  const header = document.getElementById('header');
  const sections = document.querySelectorAll('section[id]');

  window.addEventListener('scroll', () => {
    // Sticky header class
    if (window.scrollY > 50) {
      header.classList.add('scrolled');
    } else {
      header.classList.remove('scrolled');
    }

    // Scroll Spy (Active nav link)
    let currentSectionId = '';
    const scrollPosition = window.scrollY + 120; // offset

    sections.forEach(section => {
      const sectionTop = section.offsetTop;
      const sectionHeight = section.offsetHeight;

      if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
        currentSectionId = section.getAttribute('id');
      }
    });

    navLinks.forEach(link => {
      link.classList.remove('active');
      const href = link.getAttribute('href');
      if (href === `#${currentSectionId}` || (href === '#' && !currentSectionId)) {
        link.classList.add('active');
      }
    });
  });

  // ==========================================
  // 3. FAQ ACCORDION
  // ==========================================
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');

    question.addEventListener('click', () => {
      const isActive = item.classList.contains('active');

      // Close all other FAQs
      faqItems.forEach(otherItem => {
        if (otherItem !== item) {
          otherItem.classList.remove('active');
          otherItem.querySelector('.faq-answer').style.maxHeight = null;
        }
      });

      // Toggle current FAQ
      if (isActive) {
        item.classList.remove('active');
        answer.style.maxHeight = null;
      } else {
        item.classList.add('active');
        answer.style.maxHeight = answer.scrollHeight + 'px';
      }
    });
  });

  // ==========================================
  // 4. INTERACTIVE SERVICE CALCULATOR
  // ==========================================
  const profileCards = document.querySelectorAll('.calc-option-card');
  const incomeSlider = document.getElementById('income-slider');
  const incomeVal = document.getElementById('income-val');
  const priceDisplay = document.getElementById('calc-final-price');
  
  const addPayroll = document.getElementById('add-payroll');
  const addInvoices = document.getElementById('add-invoices');
  const addAnnual = document.getElementById('add-annual');
  const addConsulting = document.getElementById('add-consulting');
  const checkboxCards = document.querySelectorAll('.calc-checkbox-card');

  // Active state for profile selection cards
  profileCards.forEach(card => {
    card.addEventListener('click', () => {
      profileCards.forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      calculatePrice();
    });
  });

  // Active state styling for custom checkboxes
  checkboxCards.forEach(card => {
    card.addEventListener('click', (e) => {
      // Avoid double triggering if clicking label/checkbox directly
      if (e.target.tagName !== 'INPUT') {
        const checkbox = card.querySelector('input[type="checkbox"]');
        checkbox.checked = !checkbox.checked;
      }
      card.classList.toggle('active', card.querySelector('input').checked);
      calculatePrice();
    });
  });

  // Income slider input handler
  if (incomeSlider) {
    incomeSlider.addEventListener('input', () => {
      const val = parseInt(incomeSlider.value);
      incomeVal.textContent = `$${val.toLocaleString('es-MX')} MXN`;
      calculatePrice();
    });
  }

  function calculatePrice() {
    if (!priceDisplay) return;

    // Get active profile base price
    const activeProfileCard = document.querySelector('.calc-option-card.active');
    let basePrice = parseInt(activeProfileCard.dataset.basePrice);
    const profileType = activeProfileCard.dataset.profile;

    // Income factor modifier (more transactions/revenue = slightly higher fee due to volume)
    const income = parseInt(incomeSlider.value);
    let volumeMultiplier = 1.0;
    
    if (profileType === 'freelancer') {
      if (income > 150000) volumeMultiplier = 1.5;
      else if (income > 80000) volumeMultiplier = 1.3;
      else if (income > 40000) volumeMultiplier = 1.1;
    } else if (profileType === 'pf') {
      if (income > 180000) volumeMultiplier = 1.6;
      else if (income > 100000) volumeMultiplier = 1.4;
      else if (income > 50000) volumeMultiplier = 1.2;
    } else if (profileType === 'pm') {
      if (income > 200000) volumeMultiplier = 1.7;
      else if (income > 120000) volumeMultiplier = 1.4;
      else if (income > 60000) volumeMultiplier = 1.15;
    }

    let calculatedMonthly = basePrice * volumeMultiplier;

    // Add monthly extras
    let monthlyAddons = 0;
    let oneTimeAddons = 0;

    if (addPayroll && addPayroll.checked) {
      monthlyAddons += parseInt(addPayroll.closest('.calc-checkbox-card').dataset.addPrice);
    }
    if (addInvoices && addInvoices.checked) {
      monthlyAddons += parseInt(addInvoices.closest('.calc-checkbox-card').dataset.addPrice);
    }
    if (addConsulting && addConsulting.checked) {
      monthlyAddons += parseInt(addConsulting.closest('.calc-checkbox-card').dataset.addPrice);
    }
    if (addAnnual && addAnnual.checked) {
      oneTimeAddons += parseInt(addAnnual.closest('.calc-checkbox-card').dataset.addPrice);
    }

    const finalMonthlyPrice = Math.round(calculatedMonthly + monthlyAddons);

    // Update UI Price text
    if (oneTimeAddons > 0) {
      priceDisplay.innerHTML = `$${finalMonthlyPrice.toLocaleString('es-MX')} <span>/ mes</span> <div style="font-size: 0.85rem; color: var(--accent); margin-top: 8px;">+ $${oneTimeAddons.toLocaleString('es-MX')} Declaración Anual (Pago único)</div>`;
    } else {
      priceDisplay.innerHTML = `$${finalMonthlyPrice.toLocaleString('es-MX')} <span>/ mes</span>`;
    }

    // Dynamic CTA link anchor customizer
    const calcCta = document.getElementById('calc-cta');
    if (calcCta) {
      const profileName = activeProfileCard.querySelector('span:last-child').textContent;
      const extrasList = [];
      if (addPayroll && addPayroll.checked) extrasList.push('Nómina');
      if (addInvoices && addInvoices.checked) extrasList.push('Facturación');
      if (addAnnual && addAnnual.checked) extrasList.push('Decl. Anual');
      if (addConsulting && addConsulting.checked) extrasList.push('Asesoría Plus');

      const messageSubject = `Hola Valeria, coticé en la web el plan de ${profileName} con ingresos de $${income.toLocaleString('es-MX')} MXN${extrasList.length > 0 ? ' y extras: ' + extrasList.join(', ') : ''}. Me interesa agendar el diagnóstico.`;
      
      calcCta.addEventListener('click', () => {
        const messageTextarea = document.getElementById('message');
        const regimenSelect = document.getElementById('regimen');
        
        if (messageTextarea) {
          messageTextarea.value = messageSubject;
        }
        if (regimenSelect) {
          if (profileType === 'freelancer') regimenSelect.value = 'resico';
          else if (profileType === 'pf') regimenSelect.value = 'pf-ae';
          else if (profileType === 'pm') regimenSelect.value = 'pm';
        }
      });
    }
  }

  // Run initial calculation
  calculatePrice();

  // ==========================================
  // 5. CONTACT FORM HANDLING (SIMULATION)
  // ==========================================
  const contactForm = document.getElementById('contact-form');
  const formFeedback = document.getElementById('form-feedback');

  if (contactForm && formFeedback) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const phone = document.getElementById('phone').value.trim();
      const message = document.getElementById('message').value.trim();
      const submitBtn = contactForm.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn.textContent;

      // Simple email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        showFeedback('Por favor, ingresa un correo electrónico válido.', 'error');
        return;
      }

      // Start simulation loading state
      submitBtn.disabled = true;
      submitBtn.textContent = 'Enviando y agendando...';
      formFeedback.style.display = 'none';

      setTimeout(() => {
        // Success response
        showFeedback(`¡Muchas gracias, ${name}! Tu solicitud de diagnóstico ha sido registrada con éxito. Valeria te contactará al correo ${email} o vía WhatsApp al ${phone || 'teléfono proporcionado'} en menos de 2 horas hábiles.`, 'success');
        
        // Reset form
        contactForm.reset();
        submitBtn.disabled = false;
        submitBtn.textContent = originalBtnText;

        // Reset calculator styles
        checkboxCards.forEach(c => c.classList.remove('active'));
        profileCards.forEach(c => c.classList.remove('active'));
        profileCards[0].classList.add('active');
        if (incomeSlider) incomeSlider.value = 30000;
        if (incomeVal) incomeVal.textContent = `$30,000 MXN`;
        calculatePrice();

      }, 1500);
    });

    function showFeedback(msg, type) {
      formFeedback.textContent = msg;
      formFeedback.className = `form-feedback ${type}`;
      formFeedback.style.display = 'block';
      
      // Scroll to feedback message
      formFeedback.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  // ==========================================
  // 6. NEWSLETTER FORM SIMULATION
  // ==========================================
  const newsletterForm = document.getElementById('newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = newsletterForm.querySelector('input[type="email"]');
      const button = newsletterForm.querySelector('button');
      const originalText = button.textContent;

      button.disabled = true;
      button.textContent = '...';

      setTimeout(() => {
        alert(`¡Gracias! Te has suscrito con el correo: ${input.value}`);
        input.value = '';
        button.disabled = false;
        button.textContent = originalText;
      }, 800);
    });
  }

  // ==========================================
  // 7. SCROLL REVEAL ANIMATIONS
  // ==========================================
  const revealElements = document.querySelectorAll('.reveal');

  const revealOnScroll = () => {
    for (let i = 0; i < revealElements.length; i++) {
      const windowHeight = window.innerHeight;
      const elementTop = revealElements[i].getBoundingClientRect().top;
      const elementVisible = 100; // threshold

      if (elementTop < windowHeight - elementVisible) {
        revealElements[i].classList.add('active');
      }
    }
  };

  // Run check on scroll
  window.addEventListener('scroll', revealOnScroll);
  // Run check once on load
  revealOnScroll();
});
