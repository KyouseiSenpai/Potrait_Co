(function () {
  var CONTACT_EMAIL = "hello@portraitco.example";
  var header = document.querySelector(".site-header");
  var nav = document.querySelector(".site-nav");
  var toggle = document.querySelector(".nav-toggle");
  var lightbox = document.getElementById("lightbox");
  var lightboxImg = document.getElementById("lightbox-img");
  var lightboxCaption = document.getElementById("lightbox-caption");
  var yearEl = document.getElementById("year");
  var contactForm = document.getElementById("contact-form");

  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var revealNodes = document.querySelectorAll(".reveal");

  function markRevealsVisible() {
    revealNodes.forEach(function (el) {
      el.classList.add("is-visible");
    });
  }

  if (revealNodes.length) {
    if (reduceMotion.matches) {
      markRevealsVisible();
    } else if ("IntersectionObserver" in window) {
      var revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { root: null, rootMargin: "0px 0px -6% 0px", threshold: 0.08 }
      );
      revealNodes.forEach(function (el) {
        revealObserver.observe(el);
      });
    } else {
      markRevealsVisible();
    }
  }

  reduceMotion.addEventListener("change", function () {
    if (reduceMotion.matches) {
      markRevealsVisible();
    }
  });

  function setHeaderSolid() {
    if (!header) return;
    header.classList.toggle("is-solid", window.scrollY > 24);
  }

  setHeaderSolid();
  window.addEventListener("scroll", setHeaderSolid, { passive: true });

  var mqNav = window.matchMedia("(max-width: 768px)");

  function syncBodyNavScroll(isOpen) {
    if (mqNav.matches) {
      document.body.classList.toggle("nav-open", isOpen);
    } else {
      document.body.classList.remove("nav-open");
    }
  }

  mqNav.addEventListener("change", function () {
    if (!mqNav.matches) {
      document.body.classList.remove("nav-open");
    }
  });

  if (toggle && nav && header) {
    toggle.addEventListener("click", function () {
      var open = !nav.classList.contains("is-open");
      nav.classList.toggle("is-open", open);
      header.classList.toggle("is-nav-open", open);
      syncBodyNavScroll(open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("is-open");
        header.classList.remove("is-nav-open");
        syncBodyNavScroll(false);
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", "Open menu");
      });
    });
  }

  function openLightbox(src, caption, alt) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightboxCaption.textContent = caption || "";
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
  }

  function closeLightbox() {
    if (!lightbox || !lightboxImg) return;
    lightbox.hidden = true;
    lightboxImg.src = "";
    lightboxImg.alt = "";
    lightboxCaption.textContent = "";
    document.body.classList.remove("lightbox-open");
  }

  function getGalleryPerPage() {
    if (window.matchMedia("(max-width: 520px)").matches) {
      return 3;
    }
    if (window.matchMedia("(max-width: 768px)").matches) {
      return 4;
    }
    return 3;
  }

  var GALLERY_PAGE_MS = 580;

  function clearGallerySlideClasses(gallery) {
    if (!gallery) return;
    gallery.classList.remove(
      "is-slide-out-next",
      "is-slide-in-next",
      "is-slide-out-prev",
      "is-slide-in-prev"
    );
  }

  function initGalleryPagination(group) {
    var items = Array.prototype.slice.call(group.querySelectorAll(".gallery-item"));
    var gallery = group.querySelector(".gallery");
    var countEl = group.querySelector("[data-gallery-count]");
    var currentPage = 0;
    var resizeTimer;
    var isPaging = false;
    var viewport = null;

    if (gallery && !gallery.parentElement.classList.contains("gallery-viewport")) {
      viewport = document.createElement("div");
      viewport.className = "gallery-viewport";
      gallery.parentNode.insertBefore(viewport, gallery);
      viewport.appendChild(gallery);
    }

    if (countEl) {
      countEl.textContent = items.length + (items.length === 1 ? " photo" : " photos");
    }

    if (items.length === 0) {
      return;
    }

    var pagination = document.createElement("div");
    pagination.className = "gallery-pagination";
    pagination.hidden = true;

    var prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "gallery-page-btn gallery-page-prev";
    prevBtn.textContent = "Previous";

    var status = document.createElement("span");
    status.className = "gallery-page-status";
    status.setAttribute("aria-live", "polite");

    var nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "gallery-page-btn gallery-page-next";
    nextBtn.textContent = "Next";

    pagination.appendChild(prevBtn);
    pagination.appendChild(status);
    pagination.appendChild(nextBtn);
    group.appendChild(pagination);

    function updatePageMeta(start, end, totalPages) {
      prevBtn.disabled = isPaging || currentPage === 0;
      nextBtn.disabled = isPaging || currentPage >= totalPages - 1;
      prevBtn.setAttribute("aria-label", "Previous photos");
      nextBtn.setAttribute("aria-label", "Next photos");
      status.textContent =
        "Showing " + (start + 1) + "\u2013" + end + " of " + items.length + " \u00b7 Page " + (currentPage + 1) + " of " + totalPages;
    }

    function applyVisibleItems(start, end) {
      items.forEach(function (item, index) {
        item.hidden = index < start || index >= end;
      });
    }

    function waitForGalleryTransition(galleryEl, callback) {
      var done = false;

      function finish() {
        if (done) return;
        done = true;
        galleryEl.removeEventListener("transitionend", onEnd);
        callback();
      }

      function onEnd(event) {
        if (event.target !== galleryEl || event.propertyName !== "transform") {
          return;
        }
        finish();
      }

      galleryEl.addEventListener("transitionend", onEnd);
      window.setTimeout(finish, GALLERY_PAGE_MS + 80);
    }

    function renderPage(scrollToGallery, direction) {
      var perPage = getGalleryPerPage();
      var totalPages = Math.ceil(items.length / perPage);

      if (totalPages <= 1) {
        pagination.hidden = true;
        isPaging = false;
        items.forEach(function (item) {
          item.hidden = false;
        });
        clearGallerySlideClasses(gallery);
        return;
      }

      if (currentPage >= totalPages) {
        currentPage = totalPages - 1;
      }

      pagination.hidden = false;
      var start = currentPage * perPage;
      var end = Math.min(start + perPage, items.length);
      var shouldAnimate = direction && gallery && !reduceMotion.matches;

      function showPage() {
        applyVisibleItems(start, end);
        updatePageMeta(start, end, totalPages);

        if (scrollToGallery && gallery && !reduceMotion.matches) {
          gallery.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }

      if (!shouldAnimate) {
        showPage();
        return;
      }

      isPaging = true;
      updatePageMeta(start, end, totalPages);

      var isNext = direction > 0;
      var outClass = isNext ? "is-slide-out-next" : "is-slide-out-prev";
      var inClass = isNext ? "is-slide-in-next" : "is-slide-in-prev";

      clearGallerySlideClasses(gallery);

      requestAnimationFrame(function () {
        gallery.classList.add(outClass);
      });

      waitForGalleryTransition(gallery, function () {
        gallery.style.transition = "none";
        clearGallerySlideClasses(gallery);
        applyVisibleItems(start, end);
        gallery.classList.add(inClass);
        gallery.getBoundingClientRect();

        requestAnimationFrame(function () {
          gallery.style.transition = "";
          gallery.classList.remove(inClass);

          waitForGalleryTransition(gallery, function () {
            isPaging = false;
            updatePageMeta(start, end, totalPages);

            if (scrollToGallery) {
              gallery.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }
          });
        });
      });
    }

    prevBtn.addEventListener("click", function () {
      if (isPaging || currentPage <= 0) {
        return;
      }
      currentPage -= 1;
      renderPage(true, -1);
    });

    nextBtn.addEventListener("click", function () {
      var perPage = getGalleryPerPage();
      var totalPages = Math.ceil(items.length / perPage);
      if (isPaging || currentPage >= totalPages - 1) {
        return;
      }
      currentPage += 1;
      renderPage(true, 1);
    });

    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        renderPage(false);
      }, 150);
    });

    renderPage(false, 0);
  }

  document.querySelectorAll(".gallery-group").forEach(initGalleryPagination);

  var galleryFilterMap = {
    all: ["gallery-weddings", "gallery-portraits", "gallery-editorial"],
    weddings: ["gallery-weddings"],
    portraits: ["gallery-portraits"],
    editorial: ["gallery-editorial"]
  };

  document.querySelectorAll(".gallery-filter").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-filter");
      var visibleIds = galleryFilterMap[key] || galleryFilterMap.all;

      document.querySelectorAll(".gallery-filter").forEach(function (filterBtn) {
        var active = filterBtn === btn;
        filterBtn.classList.toggle("is-active", active);
        filterBtn.setAttribute("aria-selected", active ? "true" : "false");
      });

      var firstVisible = null;

      document.querySelectorAll(".gallery-group").forEach(function (group) {
        var show = visibleIds.indexOf(group.id) !== -1;
        group.hidden = !show;
        if (show && !firstVisible) {
          firstVisible = group;
        }
      });

      if (firstVisible && !reduceMotion.matches) {
        firstVisible.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  });

  document.querySelectorAll(".gallery-trigger").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var full = btn.getAttribute("data-full");
      var caption = btn.getAttribute("data-caption") || "";
      var img = btn.querySelector("img");
      var alt = img ? img.getAttribute("alt") || "" : "";
      if (full) openLightbox(full, caption, alt);
    });
  });

  if (lightbox) {
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) closeLightbox();
    });
  }

  var closeBtn = document.querySelector(".lightbox-close");
  if (closeBtn) {
    closeBtn.addEventListener("click", closeLightbox);
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && lightbox && !lightbox.hidden) {
      closeLightbox();
    }
  });

  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("contact-name");
      var email = document.getElementById("contact-email");
      var message = document.getElementById("contact-message");
      var to = CONTACT_EMAIL;
      var subject = encodeURIComponent("Inquiry from " + (name && name.value ? name.value : "website"));
      var bodyLines = [];
      if (email && email.value) bodyLines.push("Email: " + email.value);
      if (message && message.value) bodyLines.push("", message.value);
      var body = encodeURIComponent(bodyLines.join("\n"));
      window.location.href = "mailto:" + to + "?subject=" + subject + "&body=" + body;
    });
  }
})();
