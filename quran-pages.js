/**
 * Quran Pages & Ayah Synchronization for Quiet Listening Mode
 * Corrected version: Use Juz mapping to get correct page ranges
 */

const QuranPages = {
    currentJuz: null,
    timings: [],
    pages: [],
    currentPageIndex: -1,
    container: null,
    lastPageNum: null,
    isTransitioning: false,
    
    // Juz to Page mapping (correct page ranges for each Juz)
    JUZ_PAGES: {
        1: {first: 1, last: 22},
        2: {first: 23, last: 49},
        3: {first: 50, last: 77},
        4: {first: 78, last: 106},
        5: {first: 107, last: 137},
        6: {first: 138, last: 167},
        7: {first: 168, last: 198},
        8: {first: 199, last: 224},
        9: {first: 225, last: 249},
        10: {first: 250, last: 277},
        11: {first: 278, last: 303},
        12: {first: 304, last: 329},
        13: {first: 330, last: 367},
        14: {first: 368, last: 395},
        15: {first: 396, last: 425},
        16: {first: 426, last: 457},
        17: {first: 458, last: 489},
        18: {first: 490, last: 518},
        19: {first: 519, last: 550},
        20: {first: 551, last: 581},
        21: {first: 582, last: 604},
        22: {first: 605, last: 631},
        23: {first: 632, last: 658},
        24: {first: 659, last: 684},
        25: {first: 685, last: 714},
        26: {first: 715, last: 742},
        27: {first: 743, last: 772},
        28: {first: 773, last: 801},
        29: {first: 802, last: 821},
        30: {first: 822, last: 604}
    },

    init() {
        this.container = document.getElementById('quran-container');
        if (!this.container) {
            console.error("❌ Quran container not found");
            return;
        }
        
        console.log("✅ QuranPages initialized");
        window.addEventListener('audio-surah-change', (e) => this.handleTrackChange(e.detail));
        window.addEventListener('audio-time-update', (e) => this.handleTimeUpdate(e.detail));
    },

    async handleTrackChange({ id, edition }) {
        console.log(`📢 Track change: id=${id}, edition=${edition}`);
        
        // Edition 6 = Susi
        if (edition !== 6) {
            console.log("⚠️ Not Susi edition");
            this.clear();
            return;
        }

        const juzNum = parseInt(id);
        if (this.currentJuz === juzNum) {
            console.log("⚠️ Same Juz");
            return;
        }

        this.currentJuz = juzNum;
        console.log(`🔄 Loading Juz ${juzNum}...`);
        await this.loadJuzData(juzNum);
    },

    async loadJuzData(juzNum) {
        try {
            this.showLoading("جاري تحميل صفحات القرآن...");
            
            // Get page range from Juz mapping
            const juzInfo = this.JUZ_PAGES[juzNum];
            if (!juzInfo) {
                throw new Error(`Invalid Juz number: ${juzNum}`);
            }
            
            console.log(`✅ Juz ${juzNum}: pages ${juzInfo.first}-${juzInfo.last}`);
            
            // Build page array
            this.pages = [];
            for (let p = juzInfo.first; p <= juzInfo.last; p++) {
                this.pages.push(p);
            }
            
            console.log(`📄 Total pages: ${this.pages.length}`);
            
            // Load timing file for synchronization
            const juzStr = String(juzNum).padStart(3, '0');
            const timingUrl = `susi_time/${juzStr}_timings.json`;
            
            console.log(`📥 Loading: ${timingUrl}`);
            const response = await fetch(timingUrl);
            if (!response.ok) throw new Error(`Failed: ${response.status}`);
            
            this.timings = await response.json();
            console.log(`✅ Loaded ${this.timings.length} timing entries`);
            
            this.currentPageIndex = 0;
            await this.renderCurrentPage();
            console.log("✅ First page rendered");
            
        } catch (e) {
            console.error("❌ Error:", e);
            this.showError(`خطأ: ${e.message}`);
        }
    },

    showLoading(message) {
        this.container.innerHTML = `
            <div style="
                display: flex;
                align-items: center;
                justify-content: center;
                height: 100%;
                color: #999;
                font-size: 16px;
                flex-direction: column;
                gap: 20px;
                background: #f4f1ea;
            ">
                <div style="
                    width: 50px;
                    height: 50px;
                    border: 4px solid #e0e0e0;
                    border-top: 4px solid #b8933e;
                    border-radius: 50%;
                    animation: spin 1s linear infinite;
                "></div>
                <div>${message}</div>
            </div>
            <style>
                @keyframes spin { to { transform: rotate(360deg); } }
            </style>
        `;
    },

    showError(message) {
        this.container.innerHTML = `
            <div style="
                display: flex;
                align-items: center;
                justify-content: center;
                height: 100%;
                color: #d32f2f;
                font-size: 14px;
                padding: 20px;
                text-align: center;
                background: #f4f1ea;
            ">
                <div>
                    <div style="font-size: 40px; margin-bottom: 10px;">⚠️</div>
                    ${message}
                </div>
            </div>
        `;
    },

    async renderCurrentPage() {
        if (this.pages.length === 0) {
            console.error("❌ No pages available");
            return;
        }
        
        if (this.isTransitioning) {
            console.log("⏳ Transitioning...");
            return;
        }
        
        if (this.currentPageIndex < 0 || this.currentPageIndex >= this.pages.length) {
            console.error("❌ Invalid page index");
            return;
        }
        
        const pageNum = this.pages[this.currentPageIndex];
        const pageStr = String(pageNum).padStart(3, '0');
        
        // Multiple image sources for fallback
        const imageUrl = `https://android.quran.com/data/zips/images_1920/page${pageStr}.png`;
        const fallbackUrl = `https://quran.com/api/qdc/images/page${pageStr}.png`;

        console.log(`🖼️ Rendering page ${pageNum} (${this.currentPageIndex + 1}/${this.pages.length})`);

        this.container.innerHTML = `
            <div id="quran-page-wrapper" style="
                position: relative;
                width: 100%;
                height: 100%;
                display: flex;
                justify-content: center;
                align-items: center;
                background: #f4f1ea;
                cursor: pointer;
                overflow: hidden;
            ">
                <img 
                    src="${imageUrl}" 
                    id="page-img-${pageNum}"
                    style="
                        max-width: 100%;
                        max-height: 100%;
                        object-fit: contain;
                        user-select: none;
                        animation: fadeIn 300ms ease-in-out;
                    "
                    alt="صفحة ${pageNum}"
                    onload="console.log('✅ Page ${pageNum} loaded')"
                    onerror="
                        const img = this;
                        if (!img.dataset.fallbackTried) {
                            img.dataset.fallbackTried = 'true';
                            console.log('⚠️ Primary source failed, trying fallback...');
                            img.src = '${fallbackUrl}';
                        } else {
                            console.error('❌ All sources failed for page ${pageNum}');
                        }
                    ">
            </div>
            <style>
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
            </style>
        `;

        const wrapper = document.getElementById('quran-page-wrapper');
        if (wrapper) {
            wrapper.onclick = () => {
                console.log("🖱️ Page clicked");
                if (window.togglePlayPause) window.togglePlayPause();
            };
        }
    },

    handleTimeUpdate(time) {
        if (!this.timings.length || this.pages.length === 0) return;

        // Calculate which page should be displayed based on timing
        // Divide the total duration by number of pages to estimate page transitions
        const totalDuration = this.timings[this.timings.length - 1].end;
        const pagesPerSecond = this.pages.length / totalDuration;
        const estimatedPageIndex = Math.floor(time * pagesPerSecond);
        
        const targetPageIndex = Math.min(estimatedPageIndex, this.pages.length - 1);
        
        if (targetPageIndex !== this.currentPageIndex && targetPageIndex >= 0) {
            console.log(`🔊 Time: ${time.toFixed(1)}s → Page ${this.pages[targetPageIndex]}`);
            this.syncToPage(targetPageIndex);
        }
    },

    async syncToPage(targetPageIndex) {
        if (targetPageIndex === this.currentPageIndex) {
            return;
        }

        console.log(`📄 Flipping to page ${this.pages[targetPageIndex]} (index ${targetPageIndex})`);
        await this.flipToPage(targetPageIndex);
    },

    async flipToPage(targetPageIndex) {
        if (this.isTransitioning) return;
        
        this.isTransitioning = true;
        
        const wrapper = document.getElementById('quran-page-wrapper');
        if (wrapper) {
            wrapper.style.opacity = '0';
            wrapper.style.transition = 'opacity 150ms ease-out';
        }

        await new Promise(resolve => setTimeout(resolve, 150));

        this.currentPageIndex = targetPageIndex;
        await this.renderCurrentPage();

        if (wrapper) {
            wrapper.style.opacity = '1';
            wrapper.style.transition = 'opacity 150ms ease-in';
        }

        this.isTransitioning = false;
    },

    clear() {
        console.log("🗑️ Clearing");
        this.currentJuz = null;
        this.timings = [];
        this.pages = [];
        this.currentPageIndex = -1;
        this.lastPageNum = null;
        this.container.innerHTML = '';
    }
};

// Initialize
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => QuranPages.init());
} else {
    QuranPages.init();
}
