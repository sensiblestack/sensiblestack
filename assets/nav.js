// Navigation dropdowns, active section state, mobile menu, scrollable tables,
// article jump links, directory filtering, and screenshot lightbox.
(function () {
  function alignDropdown(item) {
    if (window.innerWidth <= 760) {
      item.classList.remove('drop-right');
      return;
    }
    var drop = item.querySelector('.drop');
    if (!drop) return;
    item.classList.remove('drop-right');
    var rect = drop.getBoundingClientRect();
    if (rect.right > window.innerWidth - 12) {
      item.classList.add('drop-right');
    }
  }

  document.querySelectorAll('.hasdrop').forEach(function (item) {
    item.addEventListener('mouseenter', function () { alignDropdown(item); });
  });

  document.addEventListener('click', function (e) {
    var btn = e.target.closest ? e.target.closest('.drop-toggle') : null;
    document.querySelectorAll('.hasdrop.open').forEach(function (el) {
      if (!btn || el !== btn.parentElement) {
        el.classList.remove('open');
        var openBtn = el.querySelector('.drop-toggle');
        if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
      }
    });
    if (!btn) return;
    var parent = btn.parentElement;
    var willOpen = !parent.classList.contains('open');
    parent.classList.toggle('open', willOpen);
    btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    if (willOpen) alignDropdown(parent);
  });

  document.addEventListener('focusin', function (e) {
    document.querySelectorAll('.hasdrop.open').forEach(function (el) {
      if (!el.contains(e.target)) {
        el.classList.remove('open');
        var openBtn = el.querySelector('.drop-toggle');
        if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
      }
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    document.querySelectorAll('.hasdrop.open').forEach(function (el) {
      el.classList.remove('open');
      var openBtn = el.querySelector('.drop-toggle');
      if (openBtn) {
        openBtn.setAttribute('aria-expanded', 'false');
        openBtn.focus();
      }
    });
  });
})();

// Active navigation link & parent section highlighting.
(function () {
  var nav = document.querySelector('header.site nav.main');
  if (!nav) return;
  function norm(pathname) {
    var p = (pathname || '/').replace(/index\.html$/, '');
    if (!p.endsWith('/')) p += '/';
    return p;
  }
  var current = norm(window.location.pathname);
  nav.querySelectorAll('a[href]').forEach(function (a) {
    try {
      var target = norm(new URL(a.href, window.location.origin).pathname);
      if (target === current) {
        a.setAttribute('aria-current', 'page');
        var parentDrop = a.closest('.hasdrop');
        if (parentDrop) parentDrop.classList.add('is-current');
      }
    } catch (e) {}
  });
  var sectionMap = [
    ['/tools/', '/tools/'],
    ['/for/', '/tools/'],
    ['/compare/', '/compare/'],
    ['/guides/', '/guides/'],
    ['/setup/', '/guides/'],
    ['/journal/', '/journal/']
  ];
  for (var i = 0; i < sectionMap.length; i++) {
    if (current.indexOf(sectionMap[i][0]) === 0) {
      nav.querySelectorAll('.hasdrop > a[href]').forEach(function (topLink) {
        try {
          if (norm(new URL(topLink.href, window.location.origin).pathname) === sectionMap[i][1]) {
            topLink.parentElement.classList.add('is-current');
          }
        } catch (e) {}
      });
      break;
    }
  }
})();

// Mobile menu: inject a toggle button so the header works on narrow screens
// without editing every page. CSS only collapses the nav when .has-burger is set.
(function () {
  var header = document.querySelector('header.site');
  var nav = header && header.querySelector('nav.main');
  if (!nav || header.querySelector('.nav-burger')) return;
  if (!nav.id) nav.id = 'site-nav';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nav-burger';
  btn.setAttribute('aria-controls', nav.id);
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-label', 'Menu');
  btn.innerHTML = '<span class="bars" aria-hidden="true"></span><span class="label">Menu</span>';
  header.insertBefore(btn, nav);
  header.classList.add('has-burger');
  function setOpen(open) {
    header.classList.toggle('nav-open', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  btn.addEventListener('click', function () { setOpen(!header.classList.contains('nav-open')); });
  document.addEventListener('click', function (e) {
    if (header.classList.contains('nav-open') && !header.contains(e.target)) {
      setOpen(false);
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && header.classList.contains('nav-open') && !nav.querySelector('.hasdrop.open')) {
      setOpen(false);
      btn.focus();
    }
  });
})();

// Scrollable tables: wrap wide tables with scroll shadows and a subtle mobile hint.
(function () {
  var tables = document.querySelectorAll('.wrap table');
  if (!tables.length) return;
  var items = [];
  tables.forEach(function (table) {
    if (table.parentElement && table.parentElement.classList.contains('table-wrap')) return;
    var wrap = document.createElement('div');
    wrap.className = 'table-wrap';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Scrollable data table');
    table.parentNode.insertBefore(wrap, table);
    wrap.appendChild(table);
    var hint = document.createElement('p');
    hint.className = 'table-scroll-hint';
    hint.setAttribute('aria-hidden', 'true');
    hint.textContent = 'Swipe or scroll table \u2192';
    wrap.insertAdjacentElement('beforebegin', hint);
    items.push({ wrap: wrap, hint: hint });
  });
  function updateScrollState() {
    items.forEach(function (item) {
      var scrollable = item.wrap.scrollWidth > item.wrap.clientWidth + 2;
      item.wrap.classList.toggle('is-scrollable', scrollable);
      item.hint.classList.toggle('is-visible', scrollable);
    });
  }
  updateScrollState();
  window.addEventListener('resize', updateScrollState, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateScrollState);
})();

// On-this-page jump navigation for long articles (5+ direct h2 sections, excluding index pages with .chips).
(function () {
  var article = document.querySelector('.wrap article');
  if (!article || article.querySelector('.chips') || article.querySelector('.toc-bar')) return;
  var headings = Array.prototype.slice.call(article.children).filter(function (el) {
    return el.tagName === 'H2';
  });
  if (headings.length < 5) return;
  var used = {};
  var toc = document.createElement('nav');
  toc.className = 'toc-bar';
  toc.setAttribute('aria-label', 'On this page');
  var title = document.createElement('p');
  title.className = 'toc-title';
  title.textContent = 'On this page';
  var list = document.createElement('ul');
  list.className = 'toc-list';
  headings.forEach(function (h) {
    if (!h.id) {
      var slug = h.textContent.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section';
      var base = slug;
      var n = 2;
      while (used[slug] || document.getElementById(slug)) {
        slug = base + '-' + (n++);
      }
      used[slug] = true;
      h.id = slug;
    } else {
      used[h.id] = true;
    }
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = '#' + h.id;
    a.textContent = h.textContent.trim();
    li.appendChild(a);
    list.appendChild(li);
  });
  toc.appendChild(title);
  toc.appendChild(list);
  article.insertBefore(toc, headings[0]);
})();

// Tools directory search & evidence filter (progressive enhancement on /tools/).
(function () {
  var input = document.getElementById('dir-search');
  var filterWrap = document.querySelector('.dir-filters');
  if (!input || !filterWrap) return;
  var groups = Array.prototype.slice.call(document.querySelectorAll('.cat-group'));
  var cards = Array.prototype.slice.call(document.querySelectorAll('.cat-group .card.toolcard'));
  var countEl = document.getElementById('dir-count');
  var emptyEl = document.getElementById('dir-empty');
  var buttons = Array.prototype.slice.call(filterWrap.querySelectorAll('.dir-filter'));
  var activeFilter = 'all';

  function apply() {
    var q = (input.value || '').trim().toLowerCase();
    var visibleCount = 0;
    groups.forEach(function (group) {
      var groupCards = Array.prototype.slice.call(group.querySelectorAll('.card.toolcard'));
      var shownInGroup = 0;
      groupCards.forEach(function (card) {
        var ev = (card.getAttribute('data-evidence') || '').toLowerCase();
        var text = (card.textContent || '').toLowerCase() + ' ' + (group.getAttribute('data-cat') || '').toLowerCase();
        var matchFilter = activeFilter === 'all' || ev === activeFilter;
        var matchQuery = !q || text.indexOf(q) !== -1;
        var show = matchFilter && matchQuery;
        card.hidden = !show;
        if (show) {
          shownInGroup++;
          visibleCount++;
        }
      });
      group.hidden = shownInGroup === 0;
    });
    if (countEl) {
      countEl.textContent = visibleCount === cards.length
        ? 'Showing all ' + cards.length + ' tools & guides'
        : 'Showing ' + visibleCount + ' of ' + cards.length;
    }
    if (emptyEl) emptyEl.hidden = visibleCount > 0;
  }

  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      activeFilter = btn.getAttribute('data-filter') || 'all';
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      apply();
    });
  });
  input.addEventListener('input', apply);
  apply();
})();

// Screenshots: click or press Enter to view full size.
(function () {
  var shots = document.querySelectorAll('figure.shot img');
  if (!shots.length) return;
  var box = document.createElement('div');
  box.className = 'lightbox';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Screenshot, full size');
  box.innerHTML = '<img alt=""><button type="button" class="lightbox-close" aria-label="Close">&times;</button>';
  document.body.appendChild(box);
  var big = box.querySelector('img');
  var closeBtn = box.querySelector('.lightbox-close');
  var opener = null;
  function open(img) {
    opener = img;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || '';
    box.hidden = false;
    document.documentElement.style.overflow = 'hidden';
    closeBtn.focus();
  }
  function close() {
    box.hidden = true;
    big.removeAttribute('src');
    document.documentElement.style.overflow = '';
    if (opener) opener.focus();
  }
  shots.forEach(function (img) {
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', 'View full size: ' + (img.alt || 'screenshot'));
    img.addEventListener('click', function () { open(img); });
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); }
    });
  });
  box.addEventListener('click', close);
  document.addEventListener('keydown', function (e) {
    if (box.hidden) return;
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      e.preventDefault();
      closeBtn.focus();
    }
  });
})();
