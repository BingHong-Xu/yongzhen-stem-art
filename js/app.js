/**
 * Main Application Logic for Yongzhen STEM+Art Showcase (Curated, Restructured & RWD Optimized)
 */

const App = {
  data: null,
  currentCategory: 'all',
  currentSubcategory: 'all',
  currentTab: 'artworks', // 'artworks' or 'process'
  searchQuery: '',
  currentPage: 1,
  pageSize: 20,
  filteredWorks: [],
  currentLightboxIndex: -1,
  showAllEpisodes: false,
  showAllTutorials: false,
  touchStartX: 0,
  touchStartY: 0,
  touchEndX: 0,
  touchEndY: 0,
  lastWindowWidth: window.innerWidth,

  async init() {
    // Initialize core UI interactions first so navigation & modals always work
    this.initNavigation();
    this.initLightbox();
    this.initVideoModal();

    if (window.lucide) {
      lucide.createIcons();
    }

    try {
      if (window.DataHelper && typeof window.DataHelper.loadData === 'function') {
        this.data = await window.DataHelper.loadData();
      } else {
        this.data = window.YONGZHEN_RAW_DATA || window.PADLET_ARCHIVE_DATA || null;
      }
    } catch (err) {
      console.error('Data load error, falling back to local dataset:', err);
      this.data = window.YONGZHEN_RAW_DATA || window.PADLET_ARCHIVE_DATA || null;
    }

    if (!this.data) {
      console.error('Failed to load dataset');
      return;
    }

    this.renderHeroStats();
    this.renderTeam();
    this.renderPavilions();
    this.renderMilestonesPhases();
    this.renderEpisodes();
    this.renderTutorials();
    this.renderDocuments();
    this.initGallery();

    // Initialize Interactive Labs
    if (window.AestheticLabs) {
      window.AestheticLabs.init();
    }

    if (window.lucide) {
      lucide.createIcons();
    }

    // Only refresh pagination layout when viewport width actually changes (avoids mobile URL-bar scroll flicker)
    let resizeTimer;
    window.addEventListener('resize', () => {
      const currentW = window.innerWidth;
      if (currentW === this.lastWindowWidth) return;
      this.lastWindowWidth = currentW;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        this.renderPagination();
      }, 180);
    });

    console.log('永貞國小跨領域美感成果網站 載入完成！');
  },

  // --- Hero Stats Counter Animation ---
  renderHeroStats() {
    const stats = [
      { id: 'statWorks', target: this.data.site_info?.total_artworks || this.data.student_works?.length || 304, label: '學生原創藝術品' },
      { id: 'statPhotos', target: this.data.site_info?.total_photos || this.data.process_photos?.length || 196, label: '課堂實踐剪影' },
      { id: 'statVideos', target: (this.data.episodes?.length || 0) + (this.data.tutorials?.length || 0), label: '專題影音與示範' },
      { id: 'statSteps', target: this.data.milestones?.length || 18, label: '跨領域實踐歷程' }
    ];

    stats.forEach(s => {
      const el = document.getElementById(s.id);
      if (!el) return;
      let count = 0;
      const step = Math.max(1, Math.ceil(s.target / 35));
      const timer = setInterval(() => {
        count += step;
        if (count >= s.target) {
          count = s.target;
          clearInterval(timer);
        }
        el.innerText = count + (s.id === 'statWorks' || s.id === 'statPhotos' ? '+' : '');
      }, 30);
    });
  },

  // --- Teaching Team ---
  renderTeam() {
    const container = document.getElementById('teamContainer');
    if (!container || !this.data.team) return;

    const roleGradients = [
      'from-indigo-600 to-purple-600',
      'from-blue-600 to-cyan-500',
      'from-pink-600 to-rose-500',
      'from-amber-600 to-orange-500',
      'from-purple-600 to-indigo-600',
      'from-emerald-600 to-teal-500'
    ];

    container.innerHTML = this.data.team.map((member, idx) => {
      const grad = roleGradients[idx % roleGradients.length];

      return `
        <div class="glass-card p-5 sm:p-6 rounded-2xl relative overflow-hidden group hover:border-indigo-500/50 transition-all flex flex-col justify-between">
          <div class="absolute -right-6 -bottom-6 w-24 h-24 bg-indigo-500/10 rounded-full blur-xl group-hover:bg-indigo-500/20 transition-all pointer-events-none"></div>
          <div>
            <div class="flex items-center gap-3.5 mb-3.5">
              <div class="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-gradient-to-tr ${grad} flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform flex-shrink-0">
                <i data-lucide="${member.icon || 'user'}" class="w-5 h-5 sm:w-6 sm:h-6"></i>
              </div>
              <div class="min-w-0">
                <h4 class="text-base sm:text-lg font-bold text-white group-hover:text-indigo-200 transition-colors leading-snug">${member.name}</h4>
                <span class="inline-block mt-0.5 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-800 text-indigo-300 border border-indigo-500/30">${member.role}</span>
              </div>
            </div>
            <p class="text-slate-300 text-sm leading-relaxed">${member.responsibility}</p>
          </div>
        </div>
      `;
    }).join('');
  },

  // --- Pavilions (Four Core Wings) ---
  renderPavilions() {
    const container = document.getElementById('pavilionsContainer');
    if (!container || !this.data.pavilions) return;

    const pavilionColorMap = {
      part1: { text: 'text-indigo-300', iconBg: 'bg-indigo-600/30 text-indigo-400', btn: 'bg-indigo-600/20 hover:bg-indigo-600 text-indigo-200 border-indigo-500/40' },
      part2: { text: 'text-cyan-300', iconBg: 'bg-cyan-600/30 text-cyan-400', btn: 'bg-cyan-600/20 hover:bg-cyan-600 text-cyan-200 border-cyan-500/40' },
      part3: { text: 'text-amber-300', iconBg: 'bg-amber-600/30 text-amber-400', btn: 'bg-amber-600/20 hover:bg-amber-600 text-amber-200 border-amber-500/40' },
      part4: { text: 'text-emerald-300', iconBg: 'bg-emerald-600/30 text-emerald-400', btn: 'bg-emerald-600/20 hover:bg-emerald-600 text-emerald-200 border-emerald-500/40' }
    };

    container.innerHTML = this.data.pavilions.map(p => {
      const col = pavilionColorMap[p.id] || pavilionColorMap.part1;

      return `
        <div class="glass-card pavilion-${p.id} p-5 sm:p-7 rounded-3xl relative overflow-hidden group transition-all flex flex-col justify-between">
          <div class="absolute top-0 right-0 w-48 h-48 bg-gradient-to-br ${p.bg_gradient} rounded-full blur-3xl opacity-40 group-hover:opacity-75 transition-opacity pointer-events-none"></div>

          <div>
            <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span class="badge-tag badge-${p.id}">${p.part}</span>
              <span class="text-xs font-semibold text-slate-300 bg-slate-800/90 px-3 py-1 rounded-full border border-slate-700 whitespace-nowrap">${p.badge}</span>
            </div>

            <div class="flex items-center gap-3.5 mb-3">
              <div class="w-11 h-11 rounded-2xl ${col.iconBg} flex items-center justify-center group-hover:scale-105 transition-all flex-shrink-0">
                <i data-lucide="${p.icon || 'sparkles'}" class="w-5 h-5"></i>
              </div>
              <div class="min-w-0">
                <h3 class="text-xl sm:text-2xl font-black text-white leading-snug">${p.title}</h3>
                <p class="text-xs sm:text-sm font-medium ${col.text}">${p.subtitle}</p>
              </div>
            </div>

            <p class="text-slate-300 text-sm leading-relaxed mb-6 mt-3">${p.desc}</p>
          </div>

          <div class="pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
            <button type="button" onclick="App.filterByCategory('${p.id}')" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl ${col.btn} active:scale-95 hover:text-white text-xs sm:text-sm font-bold border transition-all touch-target">
              <i data-lucide="eye" class="w-4 h-4 flex-shrink-0"></i> 查看展區作品
            </button>
            ${p.breakout_url ? `
              <a href="${p.breakout_url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 text-xs sm:text-sm text-slate-300 hover:text-cyan-300 transition-colors px-3 py-2 rounded-xl hover:bg-slate-800/70 touch-target">
                <span>分組教室 Padlet</span>
                <i data-lucide="external-link" class="w-3.5 h-3.5 flex-shrink-0"></i>
              </a>
            ` : ''}
          </div>
        </div>
      `;
    }).join('');
  },

  // --- Curriculum Milestones (Four Pedagogical Phases) ---
  renderMilestonesPhases() {
    const container = document.getElementById('milestonesContainer');
    if (!container || !this.data.milestones) return;

    const phases = [
      {
        title: "階段一：色彩心靈與專注奠基",
        tag: "美感啟蒙",
        dot: "bg-pink-400",
        color: "border-pink-500/40 text-pink-300 bg-pink-500/10",
        steps: this.data.milestones.slice(0, 4)
      },
      {
        title: "階段二：工藝實構與幾何光影",
        tag: "立體造物",
        dot: "bg-amber-400",
        color: "border-amber-500/40 text-amber-300 bg-amber-500/10",
        steps: this.data.milestones.slice(4, 8)
      },
      {
        title: "階段三：拓印創作與風格共融",
        tag: "版畫拓印",
        dot: "bg-indigo-400",
        color: "border-indigo-500/40 text-indigo-300 bg-indigo-500/10",
        steps: this.data.milestones.slice(8, 11)
      },
      {
        title: "階段四：數位策展與畢業展演",
        tag: "成果展現",
        dot: "bg-emerald-400",
        color: "border-emerald-500/40 text-emerald-300 bg-emerald-500/10",
        steps: this.data.milestones.slice(11, 18)
      }
    ];

    container.innerHTML = phases.map(phase => `
      <div class="glass-card p-5 sm:p-6 rounded-3xl border border-slate-800 flex flex-col justify-between">
        <div>
          <div class="flex items-start justify-between gap-2.5 mb-4 pb-3 border-b border-slate-800">
            <h3 class="text-base sm:text-lg font-bold text-white flex items-start gap-2 min-w-0 leading-snug">
              <span class="w-2.5 h-2.5 rounded-full ${phase.dot} flex-shrink-0 mt-1.5"></span>
              <span>${phase.title}</span>
            </h3>
            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${phase.color} whitespace-nowrap flex-shrink-0">${phase.tag}</span>
          </div>

          <div class="space-y-2.5">
            ${phase.steps.map(m => `
              <div class="flex items-start gap-3 p-3 rounded-xl bg-slate-900/60 hover:bg-slate-800/80 border border-slate-800/80 transition-all">
                <span class="w-6 h-6 rounded-lg ${m.status === 'completed' ? 'bg-indigo-600/30 text-indigo-300 border border-indigo-500/30' : 'bg-slate-800 text-slate-400'} flex items-center justify-center font-mono font-bold text-xs flex-shrink-0 mt-0.5">
                  ${m.step}
                </span>
                <div class="min-w-0 flex-grow">
                  <h4 class="text-sm font-bold text-slate-100 mb-0.5 leading-snug">${m.title}</h4>
                  <p class="text-xs text-slate-300/90 leading-relaxed">${m.desc}</p>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `).join('');
  },

  // --- Documentary Episodes ---
  toggleAllEpisodes() {
    this.showAllEpisodes = !this.showAllEpisodes;
    this.renderEpisodes();
    if (!this.showAllEpisodes) {
      document.getElementById('videos')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },

  renderEpisodes() {
    const container = document.getElementById('episodesContainer');
    const toggleWrap = document.getElementById('episodesToggleWrap');
    const countLabel = document.getElementById('episodesCountLabel');
    if (!container || !this.data.episodes) return;

    const total = this.data.episodes.length;
    const featuredCount = Math.min(12, total);
    const list = this.showAllEpisodes ? this.data.episodes : this.data.episodes.slice(0, featuredCount);

    if (countLabel) {
      countLabel.textContent = `顯示 ${list.length} / ${total} 部`;
    }

    container.innerHTML = list.map((ep, idx) => {
      const videoUrl = ep.video_url || ep.url || '';
      const posterUrl = ep.poster_url || '';
      const safeUrl = videoUrl.replace(/'/g, "\\'");
      const safePoster = posterUrl.replace(/'/g, "\\'");
      const encodedTitle = encodeURIComponent(ep.title || '專題紀錄片');
      const badgeText = ep.badge || '卓越領航紀錄片';
      const durText = ep.duration || 'HD';

      return `
        <article class="glass-card rounded-2xl overflow-hidden group hover:border-cyan-500/40 transition-all flex flex-col justify-between">
          <div>
            ${posterUrl ? `
              <button type="button" onclick="App.openVideoModal('${safeUrl}', '${encodedTitle}', '${safePoster}')" aria-label="播放：${ep.title}" class="block w-full relative aspect-video overflow-hidden bg-slate-950">
                <img src="${posterUrl}" alt="${ep.title}" loading="lazy" class="w-full h-full object-cover ${ep.orientation === 'portrait' ? 'object-center' : 'object-cover'} group-hover:scale-105 transition-transform duration-300">
                <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10 flex items-center justify-center group-hover:bg-black/25 transition-all">
                  <span class="w-12 h-12 rounded-full bg-indigo-600/95 text-white flex items-center justify-center shadow-xl border border-white/25 group-hover:scale-110 transition-transform">
                    <i data-lucide="play" class="w-5 h-5 fill-current ml-0.5"></i>
                  </span>
                </div>
                <span class="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-black/80 text-white text-[11px] font-mono font-bold border border-white/15">${durText}</span>
                ${ep.orientation === 'portrait' ? `<span class="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-cyan-950/85 text-cyan-200 text-[11px] font-bold border border-cyan-500/40">直式影音</span>` : ''}
              </button>
            ` : ''}
            <div class="p-4 sm:p-5 pb-3">
              <div class="flex items-center justify-between gap-2 mb-2.5">
                <span class="badge-tag bg-indigo-500/15 text-indigo-300 border border-indigo-500/35 text-[11px]">
                  <i data-lucide="video" class="w-3 h-3 flex-shrink-0"></i>
                  ${badgeText}
                </span>
                <span class="text-[11px] text-slate-400 font-mono flex-shrink-0">MP4</span>
              </div>
              <h4 class="text-sm sm:text-base font-bold text-white line-clamp-2 group-hover:text-cyan-300 transition-colors leading-snug mb-1.5">${ep.title}</h4>
              ${ep.body ? `<div class="text-xs sm:text-sm text-slate-300 line-clamp-2 leading-relaxed">${ep.body}</div>` : ''}
            </div>
          </div>

          <div class="p-4 sm:p-5 pt-0">
            <button type="button" onclick="App.openVideoModal('${safeUrl}', '${encodedTitle}', '${safePoster}')" class="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-cyan-600 hover:from-indigo-500 hover:to-cyan-500 active:scale-95 text-white text-xs sm:text-sm font-bold shadow-lg shadow-indigo-950 flex items-center justify-center gap-2 transition-all touch-target">
              <i data-lucide="play" class="w-4 h-4 fill-current flex-shrink-0"></i> 播放精華影片
            </button>
          </div>
        </article>
      `;
    }).join('');

    if (toggleWrap) {
      if (total > featuredCount) {
        toggleWrap.innerHTML = `
          <button type="button" onclick="App.toggleAllEpisodes()" class="px-5 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 active:scale-95 text-slate-100 text-xs sm:text-sm font-bold border border-indigo-500/40 hover:border-indigo-400 flex items-center gap-2 transition-all touch-target">
            <i data-lucide="${this.showAllEpisodes ? 'chevron-up' : 'chevron-down'}" class="w-4 h-4 text-indigo-300"></i>
            <span>${this.showAllEpisodes ? '收合紀錄片清單' : `展開全部 ${total} 部紀錄片`}</span>
          </button>
        `;
      } else {
        toggleWrap.innerHTML = '';
      }
    }

    if (window.lucide) lucide.createIcons();
  },

  // --- YouTube Tutorials ---
  toggleAllTutorials() {
    this.showAllTutorials = !this.showAllTutorials;
    this.renderTutorials();
  },

  renderTutorials() {
    const container = document.getElementById('tutorialsContainer');
    const toggleWrap = document.getElementById('tutorialsToggleWrap');
    const countLabel = document.getElementById('tutorialsCountLabel');
    if (!container || !this.data.tutorials) return;

    const total = this.data.tutorials.length;
    const featuredCount = Math.min(8, total);
    const list = this.showAllTutorials ? this.data.tutorials : this.data.tutorials.slice(0, featuredCount);

    if (countLabel) {
      countLabel.textContent = `顯示 ${list.length} / ${total} 部`;
    }

    container.innerHTML = list.map(tut => {
      const tutUrl = tut.url || tut.video_url || '';
      const safeUrl = tutUrl.replace(/'/g, "\\'");
      const encodedTitle = encodeURIComponent(tut.title || '教學示範');
      const isEmbeddable = tut.embeddable !== false;
      let ytId = '';
      const match = tutUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
      if (match) ytId = match[1];
      const thumbUrl = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : '';
      const safeThumb = thumbUrl.replace(/'/g, "\\'");

      return `
        <article class="glass-card rounded-2xl overflow-hidden group hover:border-purple-500/40 transition-all flex flex-col justify-between">
          <div>
            ${thumbUrl ? (isEmbeddable ? `
              <button type="button" onclick="App.openVideoModal('${safeUrl}', '${encodedTitle}', '${safeThumb}', true)" aria-label="播放：${tut.title}" class="block w-full relative aspect-video overflow-hidden bg-slate-900">
                <img src="${thumbUrl}" alt="${tut.title}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy">
                <div class="absolute inset-0 bg-black/35 flex items-center justify-center group-hover:bg-black/20 transition-all">
                  <span class="w-11 h-11 rounded-full bg-red-600/95 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <i data-lucide="play" class="w-5 h-5 fill-current ml-0.5"></i>
                  </span>
                </div>
              </button>
            ` : `
              <a href="${tutUrl}" target="_blank" rel="noopener noreferrer" aria-label="前往 YouTube 觀看：${tut.title}" class="block w-full relative aspect-video overflow-hidden bg-slate-900">
                <img src="${thumbUrl}" alt="${tut.title}" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy">
                <div class="absolute inset-0 bg-black/45 flex items-center justify-center group-hover:bg-black/30 transition-all">
                  <span class="w-11 h-11 rounded-full bg-red-600/95 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <i data-lucide="external-link" class="w-5 h-5"></i>
                  </span>
                </div>
                <span class="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/80 text-amber-300 text-[11px] font-bold border border-amber-500/40">需於 YouTube 觀看</span>
              </a>
            `) : ''}
            <div class="p-4">
              <h4 class="text-sm font-bold text-white line-clamp-2 group-hover:text-purple-300 transition-colors leading-snug">${tut.title}</h4>
            </div>
          </div>

          <div class="p-4 pt-0">
            ${isEmbeddable ? `
              <button type="button" onclick="App.openVideoModal('${safeUrl}', '${encodedTitle}', '${safeThumb}', true)" class="w-full py-2.5 px-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 active:scale-95 text-slate-200 text-xs sm:text-sm font-semibold border border-slate-700 flex items-center justify-center gap-1.5 transition-all touch-target">
                <i data-lucide="play-circle" class="w-4 h-4 text-red-500 flex-shrink-0"></i> 開啟教學示範
              </button>
            ` : `
              <a href="${tutUrl}" target="_blank" rel="noopener noreferrer" class="w-full py-2.5 px-3 rounded-xl bg-red-600/20 hover:bg-red-600 active:scale-95 text-red-200 hover:text-white text-xs sm:text-sm font-semibold border border-red-500/40 flex items-center justify-center gap-1.5 transition-all touch-target">
                <i data-lucide="external-link" class="w-4 h-4 flex-shrink-0"></i> 前往 YouTube 觀看
              </a>
            `}
          </div>
        </article>
      `;
    }).join('');

    if (toggleWrap) {
      if (total > featuredCount) {
        toggleWrap.innerHTML = `
          <button type="button" onclick="App.toggleAllTutorials()" class="px-5 py-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 active:scale-95 text-slate-100 text-xs sm:text-sm font-bold border border-purple-500/40 hover:border-purple-400 flex items-center gap-2 transition-all touch-target">
            <i data-lucide="${this.showAllTutorials ? 'chevron-up' : 'chevron-down'}" class="w-4 h-4 text-purple-300"></i>
            <span>${this.showAllTutorials ? '收合教學影片' : `展開全部 ${total} 部教學示範`}</span>
          </button>
        `;
      } else {
        toggleWrap.innerHTML = '';
      }
    }

    if (window.lucide) lucide.createIcons();
  },

  // --- Documents & Presentation Files ---
  renderDocuments() {
    const container = document.getElementById('documentsContainer');
    if (!container || !this.data.documents) return;

    container.innerHTML = this.data.documents.map((doc, idx) => {
      const targetHref = doc.file_url || doc.online_url || '#';
      const lowerHref = targetHref.toLowerCase();
      const isPdf = lowerHref.endsWith('.pdf');
      const isVideo = /\.(mp4|mov|webm|m4v)(\?|$)/i.test(lowerHref);
      const isFeatured = idx === 0 && doc.cover_url;
      const safeHref = targetHref.replace(/'/g, "\\'");
      const safeCover = (doc.cover_url || '').replace(/'/g, "\\'");

      if (isFeatured) {
        return `
          <div class="md:col-span-2 glass-card p-5 sm:p-7 rounded-3xl border-2 border-emerald-500/50 bg-gradient-to-br from-slate-900/95 via-indigo-950/40 to-emerald-950/30 flex flex-col lg:flex-row items-stretch lg:items-center gap-5 sm:gap-6 shadow-2xl">
            <img src="${doc.cover_url}" alt="${doc.title}" class="w-full lg:w-80 aspect-[16/10] object-cover rounded-2xl border border-slate-700 shadow-lg cursor-pointer hover:scale-[1.02] transition-transform flex-shrink-0" onclick="App.openPdfModal('${targetHref}', '${encodeURIComponent(doc.title)}')">
            <div class="flex-1 min-w-0 text-left">
              <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold mb-2.5 leading-snug">
                <i data-lucide="sparkles" class="w-3.5 h-3.5 flex-shrink-0"></i>
                <span>最新上傳・2026 畢業成果展完整簡報原檔 (25頁 PDF)</span>
              </div>
              <h3 class="text-lg sm:text-2xl font-black text-white mb-2 leading-snug break-words">${doc.title}</h3>
              <p class="text-sm text-slate-300 leading-relaxed mb-4">${doc.body || '教育部跨領域美感教育卓越領航計畫・苗栗永貞國小六年甲班成果展完整簡報'}</p>
              <div class="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3">
                <button type="button" onclick="App.openPdfModal('${targetHref}', '${encodeURIComponent(doc.title)}')" class="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 active:scale-95 text-white text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all touch-target">
                  <i data-lucide="eye" class="w-4 h-4 flex-shrink-0"></i>
                  <span>線上預覽完整簡報 PDF</span>
                </button>
                <a href="${targetHref}" target="_blank" rel="noopener noreferrer" download class="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-slate-100 text-sm font-bold border border-slate-600 flex items-center justify-center gap-2 transition-all touch-target">
                  <i data-lucide="download" class="w-4 h-4 text-emerald-400 flex-shrink-0"></i>
                  <span>下載 PDF 原檔</span>
                </a>
              </div>
            </div>
          </div>
        `;
      }

      return `
        <div class="glass-card p-4 sm:p-5 rounded-2xl border border-indigo-500/30 hover:border-indigo-400 transition-all flex flex-col justify-between gap-4">
          <div class="flex items-start gap-3.5 min-w-0">
            ${doc.cover_url ? `
              <img src="${doc.cover_url}" alt="${doc.title}" class="w-14 h-20 object-cover rounded-xl border border-indigo-500/40 flex-shrink-0 cursor-pointer hover:scale-105 transition-transform" onclick="${isVideo ? `App.openVideoModal('${safeHref}', '${encodeURIComponent(doc.title)}', '${safeCover}')` : `App.openPdfModal('${safeHref}', '${encodeURIComponent(doc.title)}')`}">
            ` : `
              <div class="w-11 h-11 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center flex-shrink-0 border border-indigo-500/25">
                <i data-lucide="${isVideo ? 'film' : 'file-text'}" class="w-5 h-5"></i>
              </div>
            `}
            <div class="min-w-0 flex-1">
              <h4 class="text-sm sm:text-base font-bold text-white line-clamp-2 leading-snug mb-1 break-words">${doc.title}</h4>
              <p class="text-xs sm:text-sm text-slate-400 line-clamp-2 leading-relaxed">${doc.body || (isVideo ? '跨領域美感成果輪播影片，支援手機與平板直接播放與下載。' : '跨領域美感課程完整教學手冊與成果簡報檔案')}</p>
            </div>
          </div>
          <div class="grid ${(isPdf || isVideo) ? 'grid-cols-2' : 'grid-cols-1'} gap-2 pt-3 border-t border-slate-800/80">
            ${isPdf ? `
              <button type="button" onclick="App.openPdfModal('${safeHref}', '${encodeURIComponent(doc.title)}')" class="w-full px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-indigo-300 text-xs sm:text-sm font-bold border border-indigo-500/40 transition-all flex items-center justify-center gap-1.5 touch-target">
                <i data-lucide="eye" class="w-4 h-4 flex-shrink-0"></i>
                <span>線上預覽</span>
              </button>
            ` : isVideo ? `
              <button type="button" onclick="App.openVideoModal('${safeHref}', '${encodeURIComponent(doc.title)}', '${safeCover}')" class="w-full px-3 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 text-cyan-300 text-xs sm:text-sm font-bold border border-cyan-500/40 transition-all flex items-center justify-center gap-1.5 touch-target">
                <i data-lucide="play" class="w-4 h-4 flex-shrink-0 fill-current"></i>
                <span>線上播放</span>
              </button>
            ` : ''}
            <a href="${targetHref}" target="_blank" rel="noopener noreferrer" ${(isPdf || isVideo) ? 'download' : ''} class="w-full px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-1.5 touch-target">
              <i data-lucide="${(isPdf || isVideo) ? 'download' : 'external-link'}" class="w-4 h-4 flex-shrink-0"></i>
              <span>${isPdf ? '下載 PDF' : (isVideo ? '下載影片' : '開啟資源')}</span>
            </a>
          </div>
        </div>
      `;
    }).join('');
  },

  // --- Student Works Gallery ---
  getWorkMedia(item) {
    const rawLocal = item.image_url || item.local_path || '';
    const rawOnline = item.online_url || '';

    // Check if local image exists/valid
    if (rawLocal && (rawLocal.startsWith('assets/images/') || /\.(jpg|jpeg|png|gif|webp|svg)($|\?)/i.test(rawLocal))) {
      const bustSrc = rawLocal.startsWith('assets/images/') && !rawLocal.includes('?') ? `${rawLocal}?v=20261220` : rawLocal;
      return {
        type: 'image',
        src: bustSrc,
        fallbackSrc: (rawOnline && /\.(jpg|jpeg|png|gif|webp|svg)($|\?)/i.test(rawOnline)) ? rawOnline : ''
      };
    }

    // Check if online url is an image
    if (rawOnline && /\.(jpg|jpeg|png|gif|webp|svg)($|\?)/i.test(rawOnline)) {
      return {
        type: 'image',
        src: rawOnline,
        fallbackSrc: ''
      };
    }

    // Check YouTube
    const candidateUrl = rawLocal || rawOnline;
    const ytMatch = candidateUrl.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (ytMatch) {
      return {
        type: 'youtube',
        ytId: ytMatch[1],
        src: `https://img.youtube.com/vi/${ytMatch[1]}/hqdefault.jpg`,
        linkUrl: candidateUrl
      };
    }

    // Check external link
    if (candidateUrl && (candidateUrl.startsWith('http://') || candidateUrl.startsWith('https://'))) {
      let label = '外部資源連結';
      let icon = 'external-link';
      if (candidateUrl.includes('facebook.com')) {
        label = 'Facebook 成果專頁';
        icon = 'share-2';
      } else if (candidateUrl.includes('forms.gle') || candidateUrl.includes('docs.google.com/forms')) {
        label = 'Google 表單問卷';
        icon = 'clipboard-check';
      } else if (candidateUrl.includes('photos.app.goo.gl')) {
        label = 'Google 相簿紀錄';
        icon = 'camera';
      }
      return {
        type: 'link',
        linkUrl: candidateUrl,
        label,
        icon
      };
    }

    return {
      type: 'text'
    };
  },

  getCategoryMeta(tab) {
    if (tab === 'process') {
      return [
        { id: 'all', label: '全部花絮' },
        { id: 'proc_part1', label: 'PART 1 自畫像實作' },
        { id: 'proc_part2', label: 'PART 2 窗花與蒙德里安' },
        { id: 'proc_part3', label: 'PART 3 燈罩與四面體' },
        { id: 'proc_part4', label: 'PART 4 版畫與老屋顏' },
        { id: 'proc_sel', label: '情緒色彩 SEL' },
        { id: 'proc_bouquet', label: '感恩花束製作' },
        { id: 'proc_museum', label: '美術館校外教學' },
        { id: 'proc_expo', label: '成果展與策展' }
      ];
    }
    return [
      { id: 'all', label: '全部作品' },
      { id: 'part1', label: 'PART 1 星際自畫像' },
      { id: 'part2', label: 'PART 2 星際導航格點' },
      { id: 'part3', label: 'PART 3 宇宙密碼小夜燈' },
      { id: 'part4', label: 'PART 4 母星印象・版畫' },
      { id: 'emotion', label: '色彩情緒學 (SEL)' },
      { id: 'zentangle', label: '禪繞畫 (1089)' },
      { id: 'geometry', label: '正四面體與幾何' },
      { id: 'bouquet', label: '感恩花束' },
      { id: 'guide', label: '導覽與教學資源' }
    ];
  },

  renderFilterBars() {
    const filterBar = document.getElementById('galleryFilterBar');
    const filterWrapper = document.getElementById('galleryFilterScrollWrapper');
    const heading = document.getElementById('galleryFilterHeading');
    if (!filterBar) return;

    const sourceList = this.currentTab === 'process'
      ? (this.data.process_photos || [])
      : (this.data.student_works || []);

    if (heading) {
      heading.textContent = this.currentTab === 'process' ? '依花絮主題篩選' : '依主題單元篩選';
    }

    const counts = { all: sourceList.length };
    sourceList.forEach(item => {
      const cat = item.category || 'guide';
      counts[cat] = (counts[cat] || 0) + 1;
    });

    const cats = this.getCategoryMeta(this.currentTab).filter(c => c.id === 'all' || (counts[c.id] || 0) > 0);
    filterBar.innerHTML = cats.map(c => {
      const active = this.currentCategory === c.id;
      return `
        <button type="button" data-category="${c.id}" aria-pressed="${active}" class="gallery-filter-btn ${active ? 'active' : ''} px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex-shrink-0 touch-target inline-flex items-center gap-1.5 whitespace-nowrap">
          <span>${c.label}</span>
          <span class="font-mono text-[11px] opacity-80">(${counts[c.id] || 0})</span>
        </button>
      `;
    }).join('');

    filterBar.querySelectorAll('.gallery-filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentCategory = btn.dataset.category || 'all';
        this.currentSubcategory = 'all';
        this.currentPage = 1;
        this.renderFilterBars();
        this.updateFilteredWorks();
        this.renderGallery();
      });
    });

    if (filterWrapper) {
      const updateFade = () => {
        const atEnd = filterBar.scrollLeft + filterBar.clientWidth >= filterBar.scrollWidth - 8;
        filterWrapper.classList.toggle('scrolled-end', atEnd);
      };
      filterBar.onscroll = updateFade;
      requestAnimationFrame(updateFade);
    }

    this.renderSubFilters();
  },

  renderSubFilters() {
    const section = document.getElementById('gallerySubFilterSection');
    const bar = document.getElementById('gallerySubFilterBar');
    const wrapper = document.getElementById('gallerySubFilterScrollWrapper');
    if (!section || !bar) return;

    if (this.currentCategory === 'all') {
      section.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    const sourceList = (this.currentTab === 'process'
      ? (this.data.process_photos || [])
      : (this.data.student_works || []))
      .filter(item => item.category === this.currentCategory);

    const subCounts = {};
    const subOrder = [];
    sourceList.forEach(item => {
      const sub = item.subcategory;
      if (!sub) return;
      if (!(sub in subCounts)) {
        subCounts[sub] = 0;
        subOrder.push(sub);
      }
      subCounts[sub]++;
    });

    if (subOrder.length < 2) {
      section.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    section.classList.remove('hidden');
    const pills = [
      { id: 'all', label: '全部細項', count: sourceList.length },
      ...subOrder.map(s => ({ id: s, label: s, count: subCounts[s] }))
    ];

    bar.innerHTML = pills.map(p => {
      const active = this.currentSubcategory === p.id;
      return `
        <button type="button" data-subcategory="${p.id}" aria-pressed="${active}" class="gallery-subfilter-btn ${active ? 'active' : ''} px-3 py-2 rounded-xl text-xs font-semibold transition-all flex-shrink-0 min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1 whitespace-nowrap">
          <span>${p.label}</span>
          <span class="font-mono text-[11px] opacity-80">(${p.count})</span>
        </button>
      `;
    }).join('');

    bar.querySelectorAll('.gallery-subfilter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.currentSubcategory = btn.dataset.subcategory || 'all';
        this.currentPage = 1;
        this.renderSubFilters();
        this.updateFilteredWorks();
        this.renderGallery();
      });
    });

    if (wrapper) {
      const updateFade = () => {
        const atEnd = bar.scrollLeft + bar.clientWidth >= bar.scrollWidth - 8;
        wrapper.classList.toggle('scrolled-end', atEnd);
      };
      bar.onscroll = updateFade;
      requestAnimationFrame(updateFade);
    }
  },

  initGallery() {
    const artworksBadge = document.getElementById('artworksCountBadge');
    if (artworksBadge) {
      const count = this.data.student_works?.length || this.data.site_info?.total_artworks || 304;
      artworksBadge.textContent = `(${count} 件)`;
    }
    const processBadge = document.getElementById('processCountBadge');
    if (processBadge) {
      const count = this.data.process_photos?.length || this.data.site_info?.total_photos || 196;
      processBadge.textContent = `(${count} 張)`;
    }

    this.renderFilterBars();
    this.updateFilteredWorks();
    this.renderGallery();

    const searchInput = document.getElementById('gallerySearch');
    const clearBtn = document.getElementById('gallerySearchClear');

    const syncClearBtn = () => {
      if (!clearBtn || !searchInput) return;
      clearBtn.classList.toggle('hidden', !searchInput.value);
    };

    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchQuery = e.target.value.trim().toLowerCase();
        this.currentPage = 1;
        syncClearBtn();
        this.updateFilteredWorks();
        this.renderGallery();
      });
    }

    if (clearBtn && searchInput) {
      clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        this.searchQuery = '';
        this.currentPage = 1;
        syncClearBtn();
        this.updateFilteredWorks();
        this.renderGallery();
        searchInput.focus();
      });
    }

    window.addEventListener('resize', () => {
      const filterBar = document.getElementById('galleryFilterBar');
      const filterWrapper = document.getElementById('galleryFilterScrollWrapper');
      if (filterBar && filterWrapper) {
        filterWrapper.classList.toggle('scrolled-end', filterBar.scrollLeft + filterBar.clientWidth >= filterBar.scrollWidth - 8);
      }
      const subBar = document.getElementById('gallerySubFilterBar');
      const subWrapper = document.getElementById('gallerySubFilterScrollWrapper');
      if (subBar && subWrapper) {
        subWrapper.classList.toggle('scrolled-end', subBar.scrollLeft + subBar.clientWidth >= subBar.scrollWidth - 8);
      }
    }, { passive: true });
  },

  setGalleryTab(tab) {
    this.currentTab = tab;
    this.currentCategory = 'all';
    this.currentSubcategory = 'all';
    this.currentPage = 1;

    const btnArtworks = document.getElementById('btnTabArtworks');
    const btnProcess = document.getElementById('btnTabProcess');

    if (btnArtworks) {
      btnArtworks.classList.toggle('active', tab === 'artworks');
      btnArtworks.setAttribute('aria-selected', String(tab === 'artworks'));
    }
    if (btnProcess) {
      btnProcess.classList.toggle('active', tab === 'process');
      btnProcess.setAttribute('aria-selected', String(tab === 'process'));
    }

    this.renderFilterBars();
    this.updateFilteredWorks();
    this.renderGallery();
  },

  filterByCategory(category, subSearch = '') {
    this.currentCategory = category;
    this.currentSubcategory = 'all';
    this.currentTab = 'artworks';

    const btnArtworks = document.getElementById('btnTabArtworks');
    const btnProcess = document.getElementById('btnTabProcess');
    if (btnArtworks) {
      btnArtworks.classList.add('active');
      btnArtworks.setAttribute('aria-selected', 'true');
    }
    if (btnProcess) {
      btnProcess.classList.remove('active');
      btnProcess.setAttribute('aria-selected', 'false');
    }

    const searchInput = document.getElementById('gallerySearch');
    const clearBtn = document.getElementById('gallerySearchClear');
    if (subSearch) {
      this.searchQuery = subSearch.toLowerCase();
      if (searchInput) searchInput.value = subSearch;
      if (clearBtn) clearBtn.classList.remove('hidden');
    } else if (searchInput && this.searchQuery) {
      if (clearBtn) clearBtn.classList.remove('hidden');
    }

    this.currentPage = 1;
    this.updateFilteredWorks();

    // If searching a specific emotion tag in 'emotion' category yields 0 results, fall back to 'all'
    if (category === 'emotion' && subSearch && this.filteredWorks.length === 0) {
      this.currentCategory = 'all';
      this.updateFilteredWorks();
    }

    this.renderFilterBars();
    this.renderGallery();

    const gallerySection = document.getElementById('gallerySection');
    if (gallerySection) {
      gallerySection.scrollIntoView({ behavior: 'smooth' });
    }
  },

  updateFilteredWorks() {
    const sourceList = this.currentTab === 'process'
      ? (this.data.process_photos || [])
      : (this.data.student_works || []);

    this.filteredWorks = sourceList.filter(w => {
      const matchCat = this.currentCategory === 'all' || w.category === this.currentCategory;
      const matchSub = this.currentSubcategory === 'all' || w.subcategory === this.currentSubcategory;

      let matchSearch = true;
      if (this.searchQuery) {
        const query = this.searchQuery;
        matchSearch = (
          (w.title && w.title.toLowerCase().includes(query)) ||
          (w.student_no && w.student_no.toLowerCase().includes(query)) ||
          (w.student_name && w.student_name.toLowerCase().includes(query)) ||
          (w.body && w.body.toLowerCase().includes(query)) ||
          (w.category_label && w.category_label.toLowerCase().includes(query)) ||
          (w.subcategory && w.subcategory.toLowerCase().includes(query)) ||
          (w.source_section && w.source_section.toLowerCase().includes(query))
        );
      }
      return matchCat && matchSub && matchSearch;
    });
  },

  renderGallery() {
    const grid = document.getElementById('galleryGrid');
    const countEl = document.getElementById('galleryCount');
    const paginationEl = document.getElementById('galleryPagination');
    if (!grid) return;

    if (countEl) {
      const label = this.currentTab === 'process' ? '課堂實作剪影' : '原創藝術作品';
      countEl.innerText = `共 ${this.filteredWorks.length} 件${label}`;
    }

    if (this.filteredWorks.length === 0) {
      grid.innerHTML = `
        <div class="col-span-full py-12 sm:py-16 text-center text-slate-400">
          <i data-lucide="search-x" class="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 text-slate-600"></i>
          <p class="text-sm sm:text-base">查無符合條件的作品，請嘗試切換分類或搜尋關鍵字。</p>
        </div>
      `;
      if (paginationEl) paginationEl.innerHTML = '';
      if (window.lucide) lucide.createIcons();
      return;
    }

    const startIdx = (this.currentPage - 1) * this.pageSize;
    const endIdx = startIdx + this.pageSize;
    const pageItems = this.filteredWorks.slice(startIdx, endIdx);

    grid.innerHTML = pageItems.map((item, idx) => {
      const globalIdx = startIdx + idx;
      const authorLabel = item.student_no ? `#${item.student_no} ${item.student_name || ''}`.trim() : '';
      const media = this.getWorkMedia(item);

      return `
        <article class="glass-card rounded-2xl overflow-hidden group hover:border-indigo-500/50 transition-all flex flex-col justify-between cursor-pointer" onclick="App.openLightbox(${globalIdx})">
          <div class="gallery-img-container aspect-square bg-slate-900 relative overflow-hidden">
            ${media.type === 'image' ? `
              <img src="${media.src}" alt="${item.title}" loading="lazy" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" onerror="this.onerror=null; if('${media.fallbackSrc}'){this.src='${media.fallbackSrc}'}else{this.style.display='none'; if(this.nextElementSibling)this.nextElementSibling.classList.remove('hidden');}">
              <div class="hidden w-full h-full flex flex-col items-center justify-center p-3 text-slate-400 bg-slate-800/80">
                <i data-lucide="palette" class="w-8 h-8 mb-2 text-indigo-400"></i>
                <span class="text-xs font-bold text-center text-slate-300 line-clamp-2">${item.title}</span>
              </div>
              <div class="gallery-overlay absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity p-3 sm:p-4 flex flex-col justify-end pointer-events-none">
                <span class="text-xs font-semibold text-indigo-300 flex items-center gap-1 drop-shadow">
                  <i data-lucide="maximize-2" class="w-3.5 h-3.5"></i> 點擊放大
                </span>
              </div>
            ` : media.type === 'youtube' ? `
              <img src="${media.src}" alt="${item.title}" loading="lazy" class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105">
              <div class="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/20 transition-all">
                <span class="w-10 h-10 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-lg">
                  <i data-lucide="play" class="w-4 h-4 fill-current ml-0.5"></i>
                </span>
              </div>
            ` : media.type === 'link' ? `
              <div class="w-full h-full flex flex-col items-center justify-center p-3.5 text-center bg-gradient-to-br from-slate-900 to-indigo-950/40">
                <div class="w-11 h-11 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <i data-lucide="${media.icon || 'external-link'}" class="w-5 h-5"></i>
                </div>
                <span class="text-xs font-bold text-indigo-200 line-clamp-2 px-1.5 mb-1 leading-snug" style="text-wrap: balance;">${item.title}</span>
                <span class="text-[11px] text-slate-400 font-medium">${media.label}</span>
              </div>
            ` : `
              <div class="w-full h-full flex flex-col items-center justify-center p-3.5 text-center bg-gradient-to-br from-slate-900 to-purple-950/40">
                <div class="w-11 h-11 rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                  <i data-lucide="sparkles" class="w-5 h-5"></i>
                </div>
                <span class="text-xs font-bold text-purple-200 line-clamp-2 px-1.5 mb-1 leading-snug" style="text-wrap: balance;">${item.title}</span>
                <span class="text-[11px] text-slate-400 font-medium">主題展區導覽解說</span>
              </div>
            `}
          </div>

          <div class="p-3 sm:p-3.5 flex-1 flex flex-col justify-between">
            <div>
              <div class="flex flex-wrap items-center gap-1.5 mb-1.5">
                <span class="badge-tag badge-${item.category || 'general'} text-[11px] py-0.5 px-2 max-w-full truncate">
                  ${item.category_label || '作品'}
                </span>
                ${item.subcategory ? `
                  <span class="text-[11px] font-medium text-slate-300 bg-slate-800/80 px-1.5 py-0.5 rounded border border-slate-700/80 truncate max-w-full">
                    ${item.subcategory}
                  </span>
                ` : ''}
                ${authorLabel ? `
                  <span class="text-[11px] font-mono font-bold text-indigo-300 bg-indigo-950/80 px-1.5 py-0.5 rounded border border-indigo-500/30 truncate max-w-full">
                    ${authorLabel}
                  </span>
                ` : ''}
              </div>
              <h4 class="text-xs sm:text-sm font-bold text-white line-clamp-1 group-hover:text-indigo-300 transition-colors">${item.title}</h4>
              ${item.body ? `<p class="text-[11px] sm:text-xs text-slate-400 line-clamp-2 mt-1 leading-relaxed">${item.body.replace(/<[^>]*>?/gm, '')}</p>` : ''}
            </div>
          </div>
        </article>
      `;
    }).join('');

    this.renderPagination();
    if (window.lucide) lucide.createIcons();
  },

  renderPagination() {
    const paginationEl = document.getElementById('galleryPagination');
    if (!paginationEl) return;

    const totalPages = Math.ceil(this.filteredWorks.length / this.pageSize);
    if (totalPages <= 1) {
      paginationEl.innerHTML = '';
      return;
    }

    const isNarrowMobile = window.innerWidth < 480;
    const isMobile = window.innerWidth < 640;
    const maxButtons = isMobile ? 3 : 7;
    let startPage = Math.max(1, this.currentPage - Math.floor(maxButtons / 2));
    let endPage = Math.min(totalPages, startPage + maxButtons - 1);
    if (endPage - startPage < maxButtons - 1) {
      startPage = Math.max(1, endPage - maxButtons + 1);
    }

    let pageBtns = `
      <button type="button" onclick="App.changePage(${this.currentPage - 1})" ${this.currentPage === 1 ? 'disabled' : ''} class="px-3 sm:px-3.5 py-2 rounded-xl border border-slate-700 text-xs sm:text-sm font-semibold text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 active:scale-95 touch-target whitespace-nowrap">
        ‹ 上一頁
      </button>
    `;

    if (!isNarrowMobile && startPage > 1) {
      pageBtns += `
        <button type="button" onclick="App.changePage(1)" class="min-w-[44px] h-11 rounded-xl border border-slate-700 text-xs sm:text-sm font-bold text-slate-300 hover:bg-slate-800 hover:text-white active:scale-95">1</button>
        ${startPage > 2 ? '<span class="px-1 text-slate-500 select-none">…</span>' : ''}
      `;
    }

    for (let p = startPage; p <= endPage; p++) {
      pageBtns += `
        <button type="button" onclick="App.changePage(${p})" aria-current="${p === this.currentPage ? 'page' : 'false'}" class="min-w-[44px] h-11 rounded-xl border text-xs sm:text-sm font-bold transition-all ${p === this.currentPage ? 'bg-indigo-600 border-indigo-500 text-white shadow-md' : 'border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white'} active:scale-95">
          ${p}
        </button>
      `;
    }

    if (!isNarrowMobile && endPage < totalPages) {
      pageBtns += `
        ${endPage < totalPages - 1 ? '<span class="px-1 text-slate-500 select-none">…</span>' : ''}
        <button type="button" onclick="App.changePage(${totalPages})" class="min-w-[44px] h-11 rounded-xl border border-slate-700 text-xs sm:text-sm font-bold text-slate-300 hover:bg-slate-800 hover:text-white active:scale-95">${totalPages}</button>
      `;
    }

    pageBtns += `
      <button type="button" onclick="App.changePage(${this.currentPage + 1})" ${this.currentPage === totalPages ? 'disabled' : ''} class="px-3 sm:px-3.5 py-2 rounded-xl border border-slate-700 text-xs sm:text-sm font-semibold text-slate-200 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-slate-800 active:scale-95 touch-target whitespace-nowrap">
        下一頁 ›
      </button>
    `;

    paginationEl.innerHTML = `
      <div class="flex flex-col items-center gap-2.5 w-full">
        <div class="flex items-center justify-center gap-1.5 flex-wrap">
          ${pageBtns}
        </div>
        <div class="text-xs text-slate-400 font-mono">第 ${this.currentPage} / ${totalPages} 頁</div>
      </div>
    `;
  },

  changePage(newPage) {
    const totalPages = Math.ceil(this.filteredWorks.length / this.pageSize);
    if (newPage >= 1 && newPage <= totalPages) {
      this.currentPage = newPage;
      this.renderGallery();
      const section = document.getElementById('gallerySection');
      if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  },

  // --- Lightbox Modal with Touch Swipe & Responsive Controls ---
  initLightbox() {
    document.addEventListener('keydown', (e) => {
      const modal = document.getElementById('lightboxModal');
      if (!modal || modal.classList.contains('hidden')) return;
      if (e.key === 'Escape') this.closeLightbox();
      if (e.key === 'ArrowLeft') this.prevLightbox();
      if (e.key === 'ArrowRight') this.nextLightbox();
    });

    const modal = document.getElementById('lightboxModal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeLightbox();
      });
    }

    const modalBox = document.getElementById('lightboxContentBox');
    if (modalBox) {
      modalBox.addEventListener('touchstart', (e) => {
        if (e.changedTouches && e.changedTouches.length > 0) {
          this.touchStartX = e.changedTouches[0].screenX;
          this.touchStartY = e.changedTouches[0].screenY;
        }
      }, { passive: true });

      modalBox.addEventListener('touchend', (e) => {
        if (e.changedTouches && e.changedTouches.length > 0) {
          this.touchEndX = e.changedTouches[0].screenX;
          this.touchEndY = e.changedTouches[0].screenY;
          this.handleSwipeGesture();
        }
      }, { passive: true });
    }
  },

  handleSwipeGesture() {
    const dx = this.touchEndX - this.touchStartX;
    const dy = this.touchEndY - this.touchStartY;
    // Trigger horizontal swipe only when clearly horizontal (prevents accidental swipe while scrolling descriptions)
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx > 0) {
        this.prevLightbox();
      } else {
        this.nextLightbox();
      }
    }
  },

  openLightbox(index) {
    if (index < 0 || index >= this.filteredWorks.length) return;
    this.currentLightboxIndex = index;
    const item = this.filteredWorks[index];
    const modal = document.getElementById('lightboxModal');
    if (!modal) return;

    const imgEl = document.getElementById('lightboxImg');
    const placeholderEl = document.getElementById('lightboxPlaceholder');
    const titleEl = document.getElementById('lightboxTitle');
    const tagEl = document.getElementById('lightboxTag');
    const studentEl = document.getElementById('lightboxStudent');
    const descEl = document.getElementById('lightboxDesc');
    const countEl = document.getElementById('lightboxCount');
    const countMobileEl = document.getElementById('lightboxCountMobile');
    const rawLinkEl = document.getElementById('lightboxRawLink');

    const media = this.getWorkMedia(item);

    if (media.type === 'image') {
      if (placeholderEl) placeholderEl.classList.add('hidden');
      if (imgEl) {
        imgEl.classList.remove('hidden');
        imgEl.src = media.src;
        imgEl.alt = item.title;
        imgEl.onerror = () => {
          if (media.fallbackSrc && imgEl.src !== media.fallbackSrc) {
            imgEl.src = media.fallbackSrc;
            return;
          }
          imgEl.classList.add('hidden');
          if (placeholderEl) {
            placeholderEl.classList.remove('hidden');
            placeholderEl.innerHTML = `
              <div class="w-16 h-16 rounded-2xl bg-slate-800 text-indigo-400 border border-slate-700 flex items-center justify-center mb-3 mx-auto">
                <i data-lucide="image" class="w-8 h-8"></i>
              </div>
              <h4 class="text-base font-bold text-white mb-1">${item.title}</h4>
              <p class="text-xs text-slate-400">學生作品影像載入中或離線備份</p>
            `;
            if (window.lucide) lucide.createIcons();
          }
        };
      }
      if (rawLinkEl) {
        rawLinkEl.classList.remove('hidden');
        rawLinkEl.href = media.src;
        rawLinkEl.target = '_blank';
        rawLinkEl.innerHTML = '<i data-lucide="external-link" class="w-4 h-4"></i> 開啟原圖 / 下載';
      }
    } else if (media.type === 'youtube') {
      if (imgEl) imgEl.classList.add('hidden');
      if (placeholderEl) {
        placeholderEl.classList.remove('hidden');
        placeholderEl.innerHTML = `
          <button type="button" class="w-16 h-16 rounded-full bg-red-600/90 text-white flex items-center justify-center mb-4 mx-auto shadow-lg hover:scale-105 transition-transform" onclick="App.openVideoModal('${media.linkUrl}', '${encodeURIComponent(item.title)}')">
            <i data-lucide="play" class="w-8 h-8 fill-current ml-1"></i>
          </button>
          <h4 class="text-base sm:text-lg font-bold text-white mb-2">${item.title}</h4>
          <p class="text-xs sm:text-sm text-slate-400 mb-4">點擊下方按鈕以內嵌視窗播放 YouTube 示範影片</p>
          <button type="button" onclick="App.openVideoModal('${media.linkUrl}', '${encodeURIComponent(item.title)}')" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs sm:text-sm font-bold transition-all shadow-lg active:scale-95 touch-target">
            <i data-lucide="play" class="w-4 h-4 fill-current"></i> 播放 YouTube 影片
          </button>
        `;
        if (window.lucide) lucide.createIcons();
      }
      if (rawLinkEl) {
        rawLinkEl.classList.remove('hidden');
        rawLinkEl.href = media.linkUrl;
        rawLinkEl.target = '_blank';
        rawLinkEl.innerHTML = '<i data-lucide="play-circle" class="w-4 h-4 text-red-400"></i> 前往 YouTube 觀看';
      }
    } else if (media.type === 'link') {
      if (imgEl) imgEl.classList.add('hidden');
      if (placeholderEl) {
        placeholderEl.classList.remove('hidden');
        placeholderEl.innerHTML = `
          <div class="w-16 h-16 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center mb-4 mx-auto">
            <i data-lucide="${media.icon || 'external-link'}" class="w-8 h-8"></i>
          </div>
          <h4 class="text-base sm:text-lg font-bold text-white mb-1.5">${item.title}</h4>
          <span class="text-xs text-indigo-300 font-semibold mb-4 inline-block px-3 py-1 rounded-full bg-indigo-950/80 border border-indigo-500/30">${media.label}</span>
          <div>
            <a href="${media.linkUrl}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold transition-all shadow-lg active:scale-95 touch-target">
              <span>前往外部連結</span>
              <i data-lucide="external-link" class="w-4 h-4"></i>
            </a>
          </div>
        `;
        if (window.lucide) lucide.createIcons();
      }
      if (rawLinkEl) {
        rawLinkEl.classList.remove('hidden');
        rawLinkEl.href = media.linkUrl;
        rawLinkEl.target = '_blank';
        rawLinkEl.innerHTML = '<i data-lucide="external-link" class="w-4 h-4"></i> 開啟外部連結';
      }
    } else {
      if (imgEl) imgEl.classList.add('hidden');
      if (placeholderEl) {
        placeholderEl.classList.remove('hidden');
        placeholderEl.innerHTML = `
          <div class="w-16 h-16 rounded-2xl bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center mb-4 mx-auto">
            <i data-lucide="sparkles" class="w-8 h-8"></i>
          </div>
          <h4 class="text-base sm:text-lg font-bold text-white mb-2">${item.title}</h4>
          <span class="text-xs text-purple-300 font-semibold mb-2 inline-block px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/30">主題展區導覽解說</span>
          <p class="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto">下方或右側欄位提供六年甲班策展小組的完整創作構想與教學實踐心路歷程。</p>
        `;
        if (window.lucide) lucide.createIcons();
      }
      if (rawLinkEl) {
        rawLinkEl.classList.add('hidden');
        rawLinkEl.href = '#';
      }
    }

    if (titleEl) titleEl.innerText = item.title;
    if (tagEl) {
      tagEl.className = `badge-tag badge-${item.category || 'general'} text-xs`;
      tagEl.innerText = item.category_label || '跨領域美感作品';
    }
    const subTagEl = document.getElementById('lightboxSubTag');
    if (subTagEl) {
      if (item.subcategory) {
        subTagEl.innerText = item.subcategory;
        subTagEl.classList.remove('hidden');
      } else {
        subTagEl.innerText = '';
        subTagEl.classList.add('hidden');
      }
    }
    const sourceEl = document.getElementById('lightboxSource');
    if (sourceEl) {
      if (item.source_section) {
        sourceEl.innerText = `原看板單元：${item.source_section}`;
        sourceEl.classList.remove('hidden');
      } else {
        sourceEl.innerText = '';
        sourceEl.classList.add('hidden');
      }
    }
    if (studentEl) {
      studentEl.innerText = item.student_no ? `座號: #${item.student_no} ${item.student_name || ''}`.trim() : '';
    }
    if (descEl) {
      descEl.innerHTML = item.body ? `<p class="leading-relaxed whitespace-pre-wrap">${item.body}</p>` : '<p class="text-slate-400 italic">此作品為六年甲班跨領域幾何創作成果。</p>';
    }
    const countStr = `${index + 1} / ${this.filteredWorks.length}`;
    if (countEl) countEl.innerText = countStr;
    if (countMobileEl) countMobileEl.innerText = countStr;

    modal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    if (window.lucide) lucide.createIcons();
  },

  closeLightbox() {
    const modal = document.getElementById('lightboxModal');
    if (modal) modal.classList.add('hidden');
    document.body.classList.remove('modal-open');
  },

  prevLightbox() {
    if (this.currentLightboxIndex > 0) {
      this.openLightbox(this.currentLightboxIndex - 1);
    } else {
      this.openLightbox(this.filteredWorks.length - 1);
    }
  },

  nextLightbox() {
    if (this.currentLightboxIndex < this.filteredWorks.length - 1) {
      this.openLightbox(this.currentLightboxIndex + 1);
    } else {
      this.openLightbox(0);
    }
  },

  openLightboxByWork(item) {
    if (!item) return;
    if (!this.filteredWorks || this.filteredWorks.length === 0) {
      this.filteredWorks = (this.data && this.data.student_works) ? [...this.data.student_works] : [item];
    }
    const idx = this.filteredWorks.findIndex(w => w.id === item.id);
    if (idx !== -1) {
      this.openLightbox(idx);
    } else {
      this.filteredWorks.unshift(item);
      this.openLightbox(0);
    }
  },

  openWorkInLightbox(id) {
    const allWorks = (this.data && this.data.student_works)
      ? this.data.student_works
      : (window.YONGZHEN_RAW_DATA?.student_works || window.PADLET_ARCHIVE_DATA?.student_works || []);
    const item = allWorks.find(w => w.id === id);
    if (item) {
      this.openLightboxByWork(item);
    }
  },

  // --- Video & PDF Modal ---
  initVideoModal() {
    document.addEventListener('keydown', (e) => {
      const modal = document.getElementById('videoModal');
      if (!modal || modal.classList.contains('hidden')) return;
      if (e.key === 'Escape') this.closeVideoModal();
    });

    const modal = document.getElementById('videoModal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) this.closeVideoModal();
      });
    }
  },

  openVideoModal(url, encodedTitle, posterUrl = '', embeddable = true) {
    const modal = document.getElementById('videoModal');
    const container = document.getElementById('videoPlayerContainer');
    const titleEl = document.getElementById('videoModalTitle');
    if (!modal || !container) return;

    const title = decodeURIComponent(encodedTitle || '教學影音紀錄');
    if (titleEl) titleEl.innerText = title;

    const ytMatch = (url || '').match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
    if (ytMatch) {
      const ytId = ytMatch[1];
      const thumb = posterUrl || `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`;
      if (!embeddable) {
        container.innerHTML = `
          <div class="w-full rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 p-5 sm:p-7 text-center flex flex-col items-center gap-4">
            <img src="${thumb}" alt="${title}" class="w-full max-w-md aspect-video object-cover rounded-xl border border-slate-700 shadow-lg">
            <div class="space-y-1.5 max-w-md">
              <p class="text-sm sm:text-base font-bold text-white">此影片擁有者未開放於外部網站內嵌播放</p>
              <p class="text-xs sm:text-sm text-slate-400">請點擊下方按鈕直接前往 YouTube 平台觀看完整教學內容。</p>
            </div>
            <a href="${url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-red-500 active:scale-95 text-white text-sm font-bold shadow-lg transition-all touch-target">
              <i data-lucide="external-link" class="w-4 h-4"></i>
              <span>前往 YouTube 觀看</span>
            </a>
          </div>
        `;
      } else {
        container.innerHTML = `
          <div class="flex flex-col gap-2.5">
            <div class="video-modal-yt-wrap aspect-video bg-black rounded-xl overflow-hidden">
              <iframe class="w-full h-full" src="https://www.youtube.com/embed/${ytId}?autoplay=1&rel=0" title="${title}" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>
            </div>
            <div class="flex justify-end">
              <a href="${url}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-xs sm:text-sm text-slate-200 border border-slate-700 font-semibold transition-all touch-target">
                <i data-lucide="external-link" class="w-3.5 h-3.5 text-red-400"></i>
                <span>在 YouTube 開啟</span>
              </a>
            </div>
          </div>
        `;
      }
    } else {
      const safePosterAttr = posterUrl ? `poster="${posterUrl}"` : '';
      container.innerHTML = `
        <div class="flex flex-col gap-2.5">
          <div id="html5VideoBox" class="w-full bg-black rounded-xl overflow-hidden flex items-center justify-center border border-slate-800">
            <video id="modalHtml5Video" controls autoplay playsinline preload="metadata" ${safePosterAttr} class="video-modal-html5">
              <source src="${url}" type="video/mp4">
              您的瀏覽器不支援 HTML5 影片播放。
            </video>
          </div>
          <div id="html5VideoError" class="hidden rounded-xl bg-amber-950/50 border border-amber-500/40 p-4 text-center space-y-3">
            <p class="text-sm font-bold text-amber-200">影片目前無法在此視窗內播放，可能因網路暫時中斷或裝置編碼限制。</p>
            <div class="flex flex-wrap justify-center gap-2.5">
              <a href="${url}" target="_blank" rel="noopener noreferrer" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 touch-target">
                <i data-lucide="external-link" class="w-4 h-4"></i> 新分頁開啟播放
              </a>
              <a href="${url}" download class="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 touch-target">
                <i data-lucide="download" class="w-4 h-4"></i> 下載 MP4 影片
              </a>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
            <span>支援手機／平板全螢幕與快轉拖曳播放</span>
            <div class="flex items-center gap-2">
              <a href="${url}" target="_blank" rel="noopener noreferrer" class="px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold inline-flex items-center gap-1.5 touch-target">
                <i data-lucide="external-link" class="w-3.5 h-3.5 text-cyan-400"></i> 新分頁
              </a>
              <a href="${url}" download class="px-3 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold inline-flex items-center gap-1.5 touch-target">
                <i data-lucide="download" class="w-3.5 h-3.5 text-emerald-400"></i> 下載
              </a>
            </div>
          </div>
        </div>
      `;

      const vid = document.getElementById('modalHtml5Video');
      const errBox = document.getElementById('html5VideoError');
      if (vid && errBox) {
        const showErr = () => errBox.classList.remove('hidden');
        vid.addEventListener('error', showErr);
        const srcEl = vid.querySelector('source');
        if (srcEl) srcEl.addEventListener('error', showErr);
        vid.play().catch(() => { /* Autoplay may be blocked by browser policy; user can tap Play */ });
      }
    }

    modal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    if (window.lucide) lucide.createIcons();
  },

  closeVideoModal() {
    const modal = document.getElementById('videoModal');
    const container = document.getElementById('videoPlayerContainer');
    if (modal) modal.classList.add('hidden');
    if (container) container.innerHTML = '';
    document.body.classList.remove('modal-open');
  },

  openPdfModal(url, encodedTitle) {
    const modal = document.getElementById('videoModal');
    const titleEl = document.getElementById('videoModalTitle');
    const container = document.getElementById('videoPlayerContainer');
    if (!modal || !container) return;

    const title = decodeURIComponent(encodedTitle || '成果簡報 PDF 預覽');
    if (titleEl) titleEl.innerText = title;

    container.innerHTML = `
      <div class="flex flex-col gap-2.5">
        <div class="pdf-modal-bar flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-slate-700 text-xs sm:text-sm text-slate-300">
          <span class="pdf-modal-hint leading-snug">📱 如無法滑動多頁 PDF，請新分頁全螢幕閱讀或下載：</span>
          <div class="grid grid-cols-2 sm:flex items-center gap-2 flex-shrink-0">
            <a href="${url}" target="_blank" rel="noopener noreferrer" class="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 touch-target whitespace-nowrap">
              <i data-lucide="external-link" class="w-4 h-4 flex-shrink-0"></i>
              <span>新分頁開啟</span>
            </a>
            <a href="${url}" download class="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 touch-target whitespace-nowrap">
              <i data-lucide="download" class="w-4 h-4 flex-shrink-0"></i>
              <span>下載原檔</span>
            </a>
          </div>
        </div>
        <iframe src="${url}#toolbar=1" title="${title}" class="pdf-modal-frame rounded-xl border border-slate-700 bg-white"></iframe>
      </div>
    `;

    modal.classList.remove('hidden');
    document.body.classList.add('modal-open');
    if (window.lucide) lucide.createIcons();
  },

  // --- Navigation & Mobile Menu UX ---
  initNavigation() {
    const mobileBtn = document.getElementById('mobileMenuBtn');
    const mobileNav = document.getElementById('mobileNav');
    if (!mobileBtn || !mobileNav) return;

    const openIcon = mobileBtn.querySelector('.menu-icon-open');
    const closeIcon = mobileBtn.querySelector('.menu-icon-close');

    const setMenuOpen = (isOpen) => {
      mobileNav.classList.toggle('hidden', !isOpen);
      mobileBtn.setAttribute('aria-expanded', String(isOpen));
      mobileBtn.setAttribute('aria-label', isOpen ? '關閉導覽選單' : '開啟導覽選單');
      if (openIcon) {
        openIcon.classList.toggle('hidden', isOpen);
        openIcon.classList.toggle('flex', !isOpen);
      }
      if (closeIcon) {
        closeIcon.classList.toggle('hidden', !isOpen);
        closeIcon.classList.toggle('flex', isOpen);
      }
    };

    mobileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = mobileNav.classList.contains('hidden');
      setMenuOpen(willOpen);
    });

    mobileNav.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('click', (e) => {
      if (!mobileNav.classList.contains('hidden') && !mobileNav.contains(e.target) && !mobileBtn.contains(e.target)) {
        setMenuOpen(false);
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !mobileNav.classList.contains('hidden')) {
        setMenuOpen(false);
        mobileBtn.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024 && !mobileNav.classList.contains('hidden')) {
        setMenuOpen(false);
      }
    });
  }
};

window.App = App;

// Bootstrap on DOM ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
