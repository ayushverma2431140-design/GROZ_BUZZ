class NewsApp {
    constructor() {
        this.API_key = "492f47c106344e5f91e03c0159a0df13";
        // Correction: BASE_URL must include https:// protocol for 2026 security standards
        this.BASE_URL = "https://newsapi.org/v2";

        this.state = {
            category: "general",
            query: "",
            page: 1,
            articles: [],
            totalResults: Infinity,
            loading: false
        };
        this.init();
    }

    init() {
        this.setupTheme();
        this.setupEvents();
        this.loadNews();
    }

    setupTheme() {
        // Retrieves theme from local storage or defaults to light
        const theme = localStorage.getItem("theme") || "light";
        document.documentElement.setAttribute("data-theme", theme);
        
        const themeIcon = document.getElementById("themeIcon");
        const themeToggle = document.getElementById("themeToggle");

        if (themeIcon) {
            themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
        }

        if (themeToggle) {
            themeToggle.onclick = () => {
                const current = document.documentElement.getAttribute("data-theme");
                const nextTheme = current === "dark" ? "light" : "dark";
                
                document.documentElement.setAttribute("data-theme", nextTheme);
                localStorage.setItem("theme", nextTheme);
                
                if (themeIcon) {
                    themeIcon.textContent = nextTheme === "dark" ? "☀️" : "🌙";
                }
            };
        }
    }

    setupEvents() {
        // Category selection
        document.querySelectorAll(".category-btn").forEach(btn => {
            btn.onclick = () => this.changeCategory(btn.dataset.category);
        });

        // Search with 500ms debounce to save API requests
        const searchInput = document.getElementById("searchInput");
        let timeout = null;
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                clearTimeout(timeout);
                timeout = setTimeout(() => this.search(e.target.value), 500);
            });
        }

        // Infinite scroll logic
        window.onscroll = () => {
            const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
            if (scrollTop + clientHeight >= scrollHeight - 800 && !this.state.loading) {
                if (this.state.articles.length < this.state.totalResults) {
                    this.loadMore();
                }
            }
        };

        // Open full article on card click
        document.onclick = (e) => {
            const card = e.target.closest(".news-card");
            if (card?.dataset.url) window.open(card.dataset.url, "_blank");
        };
    }

    changeCategory(category) {
        if (category === this.state.category) return;
        document.querySelectorAll(".category-btn").forEach(btn => btn.classList.remove("active"));
        const activeBtn = document.querySelector(`[data-category="${category}"]`);
        if (activeBtn) activeBtn.classList.add("active");
        
        this.resetState({ category, query: "" });
        const searchInput = document.getElementById("searchInput");
        if (searchInput) searchInput.value = "";
        
        this.loadNews();
    }

    search(query) {
        this.resetState({ query });
        this.loadNews();
    }

    async loadNews() {
        if (this.state.loading) return;
        this.hideEndMessage();
        this.toggleLoading(true);
        try {
            const url = this.buildUrl();
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.status === "ok") {
                this.state.articles = data.articles;
                this.state.totalResults = data.totalResults;
                this.renderNews(data.articles);
                this.hideError();
                if (data.articles.length === 0) this.showError("No articles found.");
            } else {
                this.showError(data.message || "Error loading news.");
            }
        } catch (error) {
            this.showError("Network error. Ensure you are running on localhost.");
        }
        this.toggleLoading(false);
    }

    async loadMore() {
        if (this.state.loading) return;
        this.state.page += 1;
        this.toggleLoading(true);
        try {
            const url = this.buildUrl();
            const response = await fetch(url);
            const data = await response.json();

            if (data.status === "ok" && data.articles.length > 0) {
                this.state.articles.push(...data.articles);
                this.renderNews(data.articles, true);
            } else {
                this.showEndMessage();
            }
        } catch (error) {
            this.state.page -= 1;
        }
        this.toggleLoading(false);
    }

    resetState(updates) {
        this.state = { ...this.state, ...updates, page: 1, articles: [], totalResults: Infinity };
        const grid = document.getElementById("newsGrid");
        if (grid) grid.innerHTML = "";
        this.hideEndMessage();
    }

    buildUrl() {
        const params = new URLSearchParams({
            apiKey: this.API_key,
            page: this.state.page,
            pageSize: 20
        });

        if (this.state.query) {
            // SEARCH uses the 'everything' endpoint
            params.append("q", this.state.query);
            return `${this.BASE_URL}/everything?${params.toString()}`;
        } else {
            // CATEGORIES use the 'top-headlines' endpoint
            params.append("country", "us");
            params.append("category", this.state.category);
            return `${this.BASE_URL}/top-headlines?${params.toString()}`;
        }
    }

    renderNews(articles, append = false) {
        const grid = document.getElementById("newsGrid");
        if (!grid) return;
        if (!append) grid.innerHTML = "";

        articles.forEach(article => {
            const card = document.createElement("div");
            card.className = "news-card";
            card.dataset.url = article.url;

            // Updated placeholder logic with 2026-safe fallback URL
            const imgHtml = article.urlToImage 
                ? `<img src="${article.urlToImage}" class="news-image" onerror="this.src='via.placeholder.com'">` 
                : `<div class="news-image default-image">NEWS</div>`;

            card.innerHTML = `
                ${imgHtml}
                <div class="news-content">
                    <h3 class="news-title">${article.title}</h3>
                    <p class="news-description">${article.description || "No description available."}</p>
                    <div class="news-meta">
                        <span class="news-source">${article.source.name || "Source"}</span>
                        <span class="news-date">${new Date(article.publishedAt).toLocaleDateString()}</span>
                    </div>
                </div>`;
            grid.appendChild(card);
        });
    }

    showError(msg) {
        const error = document.getElementById("error");
        if (error) {
            error.textContent = msg;
            error.style.display = "block";
        }
    }

    hideError() {
        const error = document.getElementById("error");
        if (error) error.style.display = "none";
    }

    showEndMessage() {
        const endMsg = document.getElementById("endMessage");
        if (endMsg) endMsg.style.display = "block";
    }

    hideEndMessage() {
        const endMsg = document.getElementById("endMessage");
        if (endMsg) endMsg.style.display = "none";
    }
    
    toggleLoading(show) {
        this.state.loading = show;
        const loader = document.getElementById("loading");
        if (loader) loader.style.display = show ? "block" : "none";
    }
}

document.addEventListener('DOMContentLoaded', () => new NewsApp());
