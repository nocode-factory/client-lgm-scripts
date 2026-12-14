function groupModules(containerSelector = "#chapterList") {
  console.log("🔄 groupModules lancé avec :", containerSelector);

  const container = document.querySelector(containerSelector);
  if (!container) return console.error("❌ Container introuvable :", containerSelector);

  const tops = Array.from(container.querySelectorAll("div[module=\"top\"]"));
  const chaptersWrappers = Array.from(container.querySelectorAll("div[module=\"chapters\"]"));

  const groups = {};

  // Grouper tops et chapters par module
  tops.forEach(top => {
    const mod = top.parentElement?.getAttribute("module") || top.getAttribute("data-module");
    if (!mod) return console.warn("Top sans module :", top);
    if (!groups[mod]) groups[mod] = { topEls: [], chapters: [] };
    groups[mod].topEls.push(top);
  });

  chaptersWrappers.forEach(wrapper => {
    const mod = wrapper.parentElement?.getAttribute("module") || wrapper.getAttribute("data-module");
    if (!mod) return console.warn("Chapters sans module :", wrapper);
    if (!groups[mod]) groups[mod] = { topEls: [], chapters: [] };
    groups[mod].chapters.push(...Array.from(wrapper.children));
  });

  container.innerHTML = "";

  Object.entries(groups).forEach(([mod, group]) => {
    const modDiv = document.createElement("div");
    modDiv.setAttribute("module", mod);
    modDiv.classList.add("chapter_preview-container");

    // Fallbacks pour module-number, title, duration si plusieurs tops
    let fallbackNumber = null, fallbackTitle = null, fallbackDuration = null;
    for (const el of group.topEls) {
      const n = el.getAttribute("module-number");
      const t = el.getAttribute("module-title");
      const d = el.getAttribute("module-duration");
      if (!fallbackNumber && n) fallbackNumber = n;
      if (!fallbackTitle && t) fallbackTitle = t;
      if (!fallbackDuration && d) fallbackDuration = d;
      if (fallbackNumber && fallbackTitle && fallbackDuration) break;
    }

    // Cloner le premier top
    const top = group.topEls[0];
    let topClone;
    if (top) {
      topClone = top.cloneNode(true);
      topClone.setAttribute("module", "top");
      topClone.style.cursor = "pointer";

      // Récupérer les valeurs à afficher
      const numberValue = top.getAttribute("module-number") || fallbackNumber;
      const titleValue = top.getAttribute("module-title") || fallbackTitle;
      const durationValue = top.getAttribute("module-duration") || fallbackDuration;

      // Injecter dans les éléments internes ou créer si manquant
      let numberEl = topClone.querySelector("[module-number]");
      if (!numberEl) {
        numberEl = document.createElement("div");
        numberEl.setAttribute("module-number", "");
        topClone.prepend(numberEl);
      }
      numberEl.textContent = numberValue ? `module ${numberValue}` : "";
      numberEl.classList.add("module-number");

      let titleEl = topClone.querySelector("[module-title]");
      if (!titleEl) {
        titleEl = document.createElement("div");
        titleEl.setAttribute("module-title", "");
        if (numberEl.nextSibling) {
          numberEl.nextSibling.before(titleEl);
        } else {
          topClone.appendChild(titleEl);
        }
      }
      titleEl.textContent = titleValue || "";
      titleEl.classList.add("module-title-small");

      let durationEl = topClone.querySelector("[module-duration]");
      if (!durationEl) {
        durationEl = document.createElement("div");
        durationEl.setAttribute("module-duration", "");
        topClone.appendChild(durationEl);
      }
      durationEl.textContent = durationValue || "";
      durationEl.classList.add("module-duration");
    } else {
      topClone = document.createElement("div");
      topClone.setAttribute("module", "top");
      topClone.textContent = `Module ${mod}`;
      topClone.style.cursor = "pointer";
    }

    modDiv.appendChild(topClone);

    // Wrapper chapters
    const chaptersWrapper = document.createElement("div");
    chaptersWrapper.setAttribute("module", "chapters");
    chaptersWrapper.classList.add("max-width-full", "module-chapters");

    group.chapters.forEach(chap => {
      chaptersWrapper.appendChild(chap.cloneNode(true));
    });

    // Cacher le divider du dernier chapitre
    const validChapters = Array.from(chaptersWrapper.children).filter(c => c.nodeType === 1);
    const last = validChapters[validChapters.length - 1];
    if (last) {
      const divider = last.querySelector("[divider] .divider");
      if (divider) {
        divider.style.display = "none";
        console.log("🙈 Divider masqué dans le dernier chapitre");
      } else {
        console.warn("⚠️ Pas de divider trouvé dans le dernier chapitre", last);
      }
    }

    modDiv.appendChild(chaptersWrapper);
    container.appendChild(modDiv);
  });

  // Petit timeout pour gérer ouverture modules et rotation chevron
  setTimeout(() => {
    const allChapters = container.querySelectorAll("div[module=\"chapters\"]");
    allChapters.forEach(wrapper => {
      const currentLink = wrapper.querySelector("[chapter-link][aria-current=\"page\"]");
      const topEl = wrapper.parentElement.querySelector("div[module=\"top\"]");
      const chevron = topEl ? topEl.querySelector("[chevron-module]") : null;

      if (currentLink) {
        wrapper.classList.add("open");
        wrapper.style.height = wrapper.scrollHeight + "px";
        if (chevron) {
          chevron.style.transform = "rotate(180deg)";
          chevron.style.transition = "transform 0.3s ease";
        }
      } else {
        wrapper.classList.remove("open");
        wrapper.style.height = "0px";
        if (chevron) {
          chevron.style.transform = "rotate(0deg)";
          chevron.style.transition = "transform 0.3s ease";
        }
      }
    });
  }, 10);

  // Toggle au clic sur top + rotation chevron
  container.querySelectorAll("div[module=\"top\"]").forEach(topEl => {
    topEl.addEventListener("click", () => {
      const parentModule = topEl.closest("[module]:not([module=\"top\"]):not([module=\"chapters\"])");
      if (!parentModule) return;

      const thisChapters = parentModule.querySelector("div[module=\"chapters\"]");
      if (!thisChapters) return;

      const chevron = topEl.querySelector("[chevron-module]");

      // Fermer les autres
      container.querySelectorAll("div[module=\"chapters\"]").forEach(other => {
        if (other !== thisChapters) {
          other.style.height = "0px";
          other.classList.remove("open");

          const otherTop = other.parentElement.querySelector("div[module=\"top\"]");
          if (otherTop) {
            const otherChevron = otherTop.querySelector("[chevron-module]");
            if (otherChevron) {
              otherChevron.style.transform = "rotate(0deg)";
              otherChevron.style.transition = "transform 0.3s ease";
            }
          }
        }
      });

      // Toggle celui cliqué
      const isOpen = thisChapters.classList.contains("open");
      if (isOpen) {
        thisChapters.style.height = "0px";
        thisChapters.classList.remove("open");
        if (chevron) {
          chevron.style.transform = "rotate(0deg)";
          chevron.style.transition = "transform 0.3s ease";
        }
      } else {
        thisChapters.style.height = thisChapters.scrollHeight + "px";
        thisChapters.classList.add("open");
        if (chevron) {
          chevron.style.transform = "rotate(180deg)";
          chevron.style.transition = "transform 0.3s ease";
        }
      }
    });
  });

  console.log("✅ groupModules terminé");
}

// Initialisation pour #chapterList + relance pour tablette
document.addEventListener("DOMContentLoaded", () => {
  groupModules("#chapterList");

  document.querySelectorAll("[course-content=\"click\"]").forEach(el => {
    el.addEventListener("click", () => {
      groupModules("#chapterListTablet");
    });
  });
});
