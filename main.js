/**
 * CMS 前端入口
 *
 * - 内容数据：data/catalog.js（CATALOG = 分类/产品，SITE = 站点与页面文案）
 * - 页面模板：本文件中的 render* 函数
 * - 路由方式：hash 路由，全部页面由 index.html 单入口动态渲染
 *
 * 新增内容时只改 data/catalog.js，不需要新增或维护 HTML 文件。
 */
(function () {
    'use strict';

    var DATA = window.CATALOG;
    var SITE = window.SITE;
    var app = document.getElementById('app');

    var SEARCH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="M16.2 16.2 21 21"></path></svg>';
    var HOME_SECTIONS = ['featured', 'products', 'about', 'contact', 'equipment'];
    var internalNavCount = 0;
    var scrollMemory = {};
    var restoreScrollOnRender = false;

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
        });
    }

    function nl2br(value) {
        return esc(value).replace(/\n/g, '<br>');
    }

    function asset(name) {
        return 'assets/gsea/' + name;
    }

    function imageSrc(src) {
        return src ? (/^assets\//.test(src) ? src : src) : 'img.jpg';
    }

    function categoryUrl(id) {
        return '#/category/' + encodeURIComponent(id);
    }

    function productUrl(id) {
        return '#/product/' + encodeURIComponent(id);
    }

    function sitemapUrl() {
        return '#/sitemap';
    }

    function absoluteUrl(hash) {
        return location.href.split('#')[0] + hash;
    }

    function mailto(subject) {
        return 'mailto:' + SITE.email + (subject ? '?subject=' + encodeURIComponent(subject) : '');
    }

    /* ------------------------------ 公共模板 ------------------------------ */

   

    function renderNavLargeScreen() {
        return SITE.nav.map(function (item) {
            if (item.mega) {
                return '<div class="nav-item mega-trigger">' +
                    '<button class="nav-mega-btn" type="button" aria-expanded="false">' +
                    esc(item.label) + ' <span class="caret">▾</span></button></div>';
            }
            if (item.dropdown) {
                var links = (item.items || []).map(function (link) {
                    return '<a href="' + esc(link.href) + '">' + esc(link.label) + '</a>';
                }).join('');
                return '<div class="nav-item dropdown-trigger" data-dropdown="' + esc(item.dropdown) + '">' +
                    '<button class="nav-dropdown-btn" type="button" aria-expanded="false">' +
                    esc(item.label) + ' <span class="caret">▾</span></button>' +
                    '<div class="nav-dropdown">' + links + '</div>' +
                    '</div>';
            }
            return '<a href="' + esc(item.href) + '">' + esc(item.label) + '</a>';
        }).join('');
    }

    function renderMegaNode(node) {
        var children = node.children || [];
        return '<li class="mega-item">' +
            '<div class="mega-line">' +
            '<a class="mega-link" href="' + esc(categoryUrl(node.id)) + '">' + esc(node.name) + '</a>' +
            (children.length ? '<button class="mega-toggle" type="button" aria-label="展开下级分类">▸</button>' : '') +
            '</div>' +
            (children.length ? '<ul class="mega-sub">' + children.map(renderMegaNode).join('') + '</ul>' : '') +
            '</li>';
    }

    function renderMega() {
        return DATA.categories.map(function (category) {
            return '<div class="mega-col">' +
                '<h4><a href="' + esc(categoryUrl(category.id)) + '">' + esc(category.name) + '</a></h4>' +
                '<ul>' + (category.children || []).map(renderMegaNode).join('') + '</ul>' +
                '</div>';
        }).join('');
    }

    function renderHeader() {
        var smallNavHtml = window.SmallScreenNav ? window.SmallScreenNav.render(DATA, SITE) : '';
        document.getElementById('siteHeaderHost').innerHTML =
            '<header class="site-header" id="siteHeader">' +
            '<div class="container header-inner">' +
            '<button class="menu-toggle" id="menuToggle" type="button" aria-label="打开菜单"><span></span><span></span><span></span></button>' +
            '<a class="logo" href="#/" aria-label="' + esc(SITE.brand) + '首页">' +
            '<img src="' + asset(SITE.logo) + '" alt="' + esc(SITE.brandEn) + '" onerror="this.src=\'' + esc(SITE.fallbackImage) + '\'">' +
            '</a>' +
            '<nav class="nav nav-large-screen" id="mainNavLargeScreen" aria-label="主导航">' + renderNavLargeScreen() + '</nav>' +
            '<div class="header-tools">' +
            '<button class="search-trigger" type="button" aria-label="搜索产品">' + SEARCH_SVG + '</button>' +
            '<button class="lang-switcher" type="button" aria-label="切换语言">' +
            '<span class="flag" aria-hidden="true">★</span><span class="lang-text">Chinese (Simplified)</span><span class="caret">▾</span>' +
            '</button>' +
            '</div>' +
            '</div>' +
            '<div class="mega-menu" id="megaMenu" aria-hidden="true">' +
            '<div class="container mega-grid">' + renderMega() + '</div>' +
            '</div>' +
            '</header>' + smallNavHtml;
    }
    // 打开小屏侧边导航
    function openNav() {
        if (window.SmallScreenNav) { window.SmallScreenNav.open(); }
    }
    // 关闭小屏侧边导航
    function closeNav() {
        if (window.SmallScreenNav) { window.SmallScreenNav.close(); }
    }
    function renderFooter() {
        var categories = DATA.categories.slice(0, SITE.footer.categoryLimit).map(function (category) {
            return '<a href="' + esc(categoryUrl(category.id)) + '">' + esc(category.name) + '</a>';
        }).join('');

        var columns = SITE.footer.columns.map(function (column) {
            var links = column.links.map(function (link) {
                return '<a href="' + esc(link.href) + '">' + esc(link.label) + '</a>';
            }).join('');
            return '<div class="footer-col"><h4>' + esc(column.title) + '</h4>' + links + '</div>';
        }).join('');

        document.getElementById('siteFooterHost').innerHTML =
            '<footer class="site-footer">' +
            '<div class="container footer-grid">' +
            '<div class="footer-brand">' +
            '<img src="' + asset(SITE.footerLogo) + '" alt="' + esc(SITE.brand) + '" onerror="this.src=\'' + esc(SITE.fallbackImage) + '\'">' +
            '<p>' + esc(SITE.footer.description) + '</p>' +
            '<p>' + esc(SITE.address) + '</p>' +
            '<p>电话：' + esc(SITE.phone) + '<br>传真：' + esc(SITE.fax) + '<br>邮箱：' + esc(SITE.email) + '</p>' +
            '</div>' +
            '<div class="footer-col"><h4>产品分类</h4>' + categories + '</div>' +
            columns +
            '</div>' +
            '<div class="copyright">' +
            '<div class="container copyright-inner">' +
            '<p>' + esc(SITE.copyright) + '</p>' +
            '<p>' + esc(SITE.footer.note) + '</p>' +
            '</div>' +
            '</div>' +
            '</footer>';
    }

    function renderSearchOverlay() {
        document.getElementById('overlayHost').innerHTML =
            '<div class="overlay-panel search-overlay" id="searchOverlay" role="dialog" aria-modal="true" aria-label="产品搜索">' +
            '<div class="overlay-panel-inner">' +
            '<div class="overlay-head">' +
            '<h3>搜索产品</h3>' +
            '<button class="overlay-close" type="button" data-close="searchOverlay" aria-label="关闭">×</button>' +
            '</div>' +
            '<div class="search-box">' + SEARCH_SVG +
            '<input type="search" id="searchInput" placeholder="输入产品名称、主题、标签或分类，如：液压泵、蝶阀、救生艇" autocomplete="off">' +
            '</div>' +
            '<div class="search-hint">支持多个关键词，用空格分隔；结果按匹配度排序。</div>' +
            '<div class="search-results" id="searchResults"></div>' +
            '</div>' +
            '</div>';
    }

    function breadcrumb(path, trailing) {
        var items = path.map(function (node, index) {
            var isLast = index === path.length - 1 && !trailing;
            return isLast ? '<span>' + esc(node.name) + '</span>' :
                '<a href="' + esc(categoryUrl(node.id)) + '">' + esc(node.name) + '</a>';
        });
        if (trailing) { items.push('<span>' + esc(trailing) + '</span>'); }
        return '<nav class="crumbs" aria-label="面包屑"><a href="#/">主页</a>' + items.join('<i>/</i>') + '</nav>';
    }

    function productCard(product) {
        return '<a class="product-card" href="' + esc(productUrl(product.id)) + '">' +
            '<div class="product-card-img"><img src="' + esc(imageSrc(product.image)) + '" alt="' + esc(product.name) + '" onerror="this.src=\'' + esc(SITE.fallbackImage) + '\'"></div>' +
            '<div class="product-card-body">' +
            '<h3>' + esc(product.name) + '</h3>' +
            '<p class="product-subject">' + esc(product.subject) + '</p>' +
            '<p class="product-desc">' + esc(product.description) + '</p>' +
            '<span class="product-more">查看详情 →</span>' +
            '</div>' +
            '</a>';
    }

    function categoryTreeHtml(selectedId) {
        function nodeHtml(node) {
            var children = node.children || [];
            var selected = selectedId === node.id ? ' selected' : '';
            return '<li class="tree-node' + (children.length ? '' : ' leaf') + '">' +
                '<div class="tree-row">' +
                '<button class="tree-toggle" type="button" aria-label="展开下级">▸</button>' +
                '<a class="tree-label' + selected + '" href="' + esc(categoryUrl(node.id)) + '">' + esc(node.name) + '</a>' +
                '</div>' +
                (children.length ? '<ul class="tree-list">' + children.map(nodeHtml).join('') + '</ul>' : '') +
                '</li>';
        }
        return '<ul class="tree-list">' + DATA.categories.map(nodeHtml).join('') + '</ul>';
    }

    function buildJsonLd(graph) {
        return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
    }

    /* ------------------------------ 首页 ------------------------------ */

    function renderHome() {
        var home = SITE.home;
        var featuredProducts = DATA.products.slice(0, home.products.limit).map(productCard).join('');

        var heroFeatures = home.hero.features.map(function (feature) {
            return '<div class="hero-feature"><strong>' + esc(feature.value) + '</strong>' +
                '<span>' + esc(feature.label) + '</span><p>' + nl2br(feature.text) + '</p></div>';
        }).join('');

        var featureItems = home.features.items.map(function (item) {
            return '<article class="feature-item">' +
                '<div class="feature-icon-wrap">' +
                '<img class="feature-icon" src="' + asset(item.icon) + '" alt="" onerror="this.src=\'' + esc(SITE.fallbackImage) + '\'">' +
                '</div>' +
                '<div class="feature-copy">' +
                '<h3><a href="' + esc(categoryUrl(item.categoryId)) + '">' + esc(item.name) + '</a></h3>' +
                '<p>' + esc(item.text) + '</p>' +
                '</div>' +
                '<div class="feature-pic"><img src="' + asset(item.image) + '" alt="' + esc(item.name) + '" onerror="this.src=\'' + esc(SITE.fallbackImage) + '\'"></div>' +
                '</article>';
        }).join('');

        var statCards = home.stats.map(function (stat) {
            return '<a class="stat-card" href="' + esc(stat.href) + '" style="background-image:url(\'' + asset(stat.image) + '\')">' +
                '<div class="stat-inner"><strong>' + esc(stat.value) + '</strong><h3>' + stat.title + '</h3><span class="btn btn-yellow">了解更多</span></div>' +
                '</a>';
        }).join('');

        var equipCards = home.equipment.items.map(function (item) {
            return '<a class="equip-card" href="' + esc(categoryUrl(item.categoryId)) + '" style="background-image:url(\'' + asset(item.image) + '\')">' +
                '<span class="equip-en">' + esc(item.en) + '</span><h3>' + esc(item.name) + '</h3><span class="equip-btn">' + esc(item.cta) + '</span>' +
                '</a>';
        }).join('');

        var aboutParagraphs = home.about.paragraphs.map(function (paragraph) {
            return '<p>' + esc(paragraph) + '</p>';
        }).join('');

        var body =
            '<section class="hero" id="home" style="background-image:url(\'' + asset(home.hero.image) + '\')">' +
            '<div class="hero-mask"></div>' +
            '<div class="container hero-inner">' +
            '<div class="hero-copy">' +
            '<p class="hero-kicker">' + esc(home.hero.kicker) + '</p>' +
            '<h1>' + esc(home.hero.title) + '</h1>' +
            '<p class="hero-text">' + esc(home.hero.text) + '</p>' +
            '<div class="hero-buttons">' +
            '<a class="btn btn-yellow" href="' + esc(home.hero.primary.href) + '">' + esc(home.hero.primary.label) + '</a>' +
            '<a class="btn btn-outline" href="' + esc(home.hero.secondary.href) + '">' + esc(home.hero.secondary.label) + '</a>' +
            '</div>' +
            '</div>' +
            '<div class="hero-features">' + heroFeatures + '</div>' +
            '</div>' +
            '</section>' +

            '<section class="section features" id="featured">' +
            '<div class="container"><h2 class="section-title">' + esc(home.features.title) + '</h2>' +
            '<div class="feature-grid">' + featureItems + '</div></div>' +
            '</section>' +

            '<section class="stat-band" aria-label="公司优势">' + statCards + '</section>' +

            '<section class="section equipment" id="equipment">' +
            '<div class="container"><h2 class="section-title">' + esc(home.equipment.title) + '</h2>' +
            '<div class="equip-grid">' + equipCards + '</div></div>' +
            '</section>' +

            '<section class="section products" id="products">' +
            '<div class="container"><h2 class="section-title">' + esc(home.products.title) + '</h2>' +
            '<div class="product-grid">' + featuredProducts + '</div>' +
            '<div class="center-action"><a class="btn btn-blue" href="' + esc(sitemapUrl()) + '">浏览全部产品 →</a></div></div>' +
            '</section>' +

            '<section class="about" id="about">' +
            '<div class="container about-inner">' +
            '<div class="about-pic"><img src="' + asset(home.about.image) + '" alt="船舶与船用设备" onerror="this.src=\'' + esc(SITE.fallbackImage) + '\'"></div>' +
            '<div class="about-copy"><h2>' + esc(home.about.title) + '</h2>' + aboutParagraphs +
            '<a class="btn btn-blue" href="' + esc(home.about.cta.href) + '">' + esc(home.about.cta.label) + '</a></div>' +
            '</div>' +
            '</section>' +

            '<section class="support" id="contact">' +
            '<div class="container support-inner">' +
            '<h2>' + esc(home.support.title) + '</h2>' +
            '<p>电话：' + esc(SITE.phone) + '　或发送电子邮件至：<a href="' + esc(mailto()) + '">' + esc(home.support.emailLabel) + '</a></p>' +
            '<a class="btn btn-blue" href="' + esc(mailto('产品咨询')) + '">获取报价</a>' +
            '</div>' +
            '</section>';

        return {
            title: SITE.seo.homeTitle,
            description: SITE.seo.homeDescription,
            keywords: SITE.seo.keywords,
            bodyClass: 'home-page',
            body: body
        };
    }

    /* ------------------------------ 分类页 ------------------------------ */

    function renderCategory(node) {
        var path = DATA.getPath(node.id);
        var products = DATA.getProductsByCategory(node.id, true);
        var children = node.children || [];

        var childCards = children.map(function (child) {
            var childProducts = DATA.getProductsByCategory(child.id, true);
            var image = childProducts.length ? imageSrc(childProducts[0].image) : asset(SITE.home.about.image);
            return '<a class="subcat-card" href="' + esc(categoryUrl(child.id)) + '">' +
                '<img src="' + esc(image) + '" alt="' + esc(child.name) + '" onerror="this.src=\'' + esc(SITE.fallbackImage) + '\'">' +
                '<h3>' + esc(child.name) + '</h3><span>' + childProducts.length + ' 个产品 →</span>' +
                '</a>';
        }).join('');

        var body =
            '<section class="page-hero" style="background-image:url(\'' + asset('heroCargo.webp') + '\')">' +
            '<div class="page-hero-mask"></div>' +
            '<div class="container page-hero-inner">' +
            breadcrumb(path) +
            '<h1>' + esc(node.name) + '</h1>' +
            '<p>浏览' + esc(node.name) + '及其子分类下的全部 ' + products.length + ' 个产品，查看图片、主题、描述与规格参数。</p>' +
            '</div>' +
            '</section>' +
            '<section class="section category-page">' +
            '<div class="container category-layout">' +
            '<aside class="category-sidebar">' +
            '<h2>产品分类</h2>' +
            '<div class="catalog-tree" id="catalogTree" data-selected="' + esc(node.id) + '">' + categoryTreeHtml(node.id) + '</div>' +
            '</aside>' +
            '<div class="category-main">' +
            (children.length ? '<h2 class="block-title">子分类</h2><div class="subcat-grid">' + childCards + '</div>' : '') +
            '<div class="catalog-bar"><strong>' + esc(node.name) + '产品</strong><span>共 ' + products.length + ' 个产品</span></div>' +
            '<div class="product-grid">' +
            (products.length ? products.map(productCard).join('') : '<div class="catalog-empty">该分类下暂无产品，可继续添加子分类或产品数据。</div>') +
            '</div>' +
            '</div>' +
            '</div>' +
            '</section>';

        var jsonLd = buildJsonLd([
            { '@type': 'CollectionPage', name: path.map(function (n) { return n.name; }).join(' - '), description: node.name + '产品目录' },
            {
                '@type': 'BreadcrumbList', itemListElement: path.map(function (n, i) {
                    return { '@type': 'ListItem', position: i + 1, name: n.name, item: absoluteUrl(categoryUrl(n.id)) };
                })
            }
        ]);

        return {
            title: path.map(function (n) { return n.name; }).join(' - ') + ' - ' + SITE.brand,
            description: node.name + '分类产品目录，包含 ' + products.length + ' 个产品。查看产品图片、主题、描述与规格参数。',
            keywords: node.name + ',船用零件,' + SITE.brand,
            bodyClass: 'inner-page',
            body: body,
            jsonLd: jsonLd
        };
    }

    /* ------------------------------ 产品页 ------------------------------ */

    function renderProduct(product) {
        var path = DATA.getPath(product.categoryId);
        var specs = (product.specs || []).map(function (pair) {
            return '<tr><th>' + esc(pair[0]) + '</th><td>' + esc(pair[1]) + '</td></tr>';
        }).join('');
        var tags = (product.tags || []).map(function (tag) {
            return '<span class="tag">' + esc(tag) + '</span>';
        }).join('');
        var parent = path.length > 1 ? path[path.length - 2].id : path[0].id;
        var related = DATA.getProductsByCategory(parent, true).filter(function (p) {
            return p.id !== product.id;
        }).slice(0, 4);
        var fallback = related.length ? related : DATA.products.filter(function (p) {
            return p.id !== product.id;
        }).slice(0, 4);

        var body =
            '<section class="page-hero compact" style="background-image:url(\'' + asset('heroDeck.webp') + '\')">' +
            '<div class="page-hero-mask"></div>' +
            '<div class="container page-hero-inner">' + breadcrumb(path, product.name) + '<h1>' + esc(product.name) + '</h1></div>' +
            '</section>' +
            '<section class="section product-page">' +
            '<div class="container">' +
            '<div class="product-page-grid">' +
            '<div class="product-gallery">' +
            '<img src="' + esc(imageSrc(product.image)) + '" alt="' + esc(product.name) + '" onerror="this.src=\'' + esc(SITE.fallbackImage) + '\'">' +
            '<p class="gallery-note">产品图片仅供参考，可根据船舶工况定制规格。</p>' +
            '</div>' +
            '<div class="product-detail-copy">' +
            '<span class="product-category"><a href="' + esc(categoryUrl(product.categoryId)) + '">' + esc(path[path.length - 1].name) + '</a></span>' +
            '<h2>' + esc(product.name) + '</h2>' +
            '<p class="product-subject">' + esc(product.subject) + '</p>' +
            '<p class="product-description">' + esc(product.description) + '</p>' +
            '<div class="tags">' + tags + '</div>' +
            (specs ? '<h3>规格参数</h3><table class="spec-table">' + specs + '</table>' : '') +
            '<div class="product-actions">' +
            '<a class="btn btn-blue" href="#/contact">获取报价</a>' +
            '<a class="btn btn-outline-dark" href="' + esc(mailto('咨询：' + product.name)) + '">邮件咨询</a>' +
            '<a class="btn btn-outline-dark" href="' + esc(categoryUrl(product.categoryId)) + '" data-history-back>返回上一页</a>' +
            '</div>' +
            '</div>' +
            '</div>' +
            '<div class="related-products">' +
            '<h2 class="block-title">相关产品</h2>' +
            '<div class="product-grid">' + fallback.map(productCard).join('') + '</div>' +
            '</div>' +
            '</div>' +
            '</section>';

        var jsonLd = buildJsonLd([
            {
                '@type': 'Product',
                name: product.name,
                image: absoluteUrl(imageSrc(product.image)),
                description: product.description,
                sku: product.id,
                brand: { '@type': 'Brand', name: SITE.brandEn },
                category: path.map(function (n) { return n.name; }).join(' / ')
            },
            {
                '@type': 'BreadcrumbList',
                itemListElement: path.map(function (n, i) {
                    return { '@type': 'ListItem', position: i + 1, name: n.name, item: absoluteUrl(categoryUrl(n.id)) };
                }).concat([{ '@type': 'ListItem', position: path.length + 1, name: product.name, item: absoluteUrl(productUrl(product.id)) }])
            }
        ]);

        return {
            title: product.name + ' - ' + product.subject + ' - ' + SITE.brand,
            description: product.description,
            keywords: product.name + ',' + (product.tags || []).join(',') + ',船用零件',
            bodyClass: 'inner-page',
            body: body,
            jsonLd: jsonLd
        };
    }

    /* ------------------------------ 站点地图 ------------------------------ */

    function renderSitemap() {
        var categoryLinks = DATA.categories.map(function (node) {
            function walk(item) {
                var children = item.children || [];
                return '<li><a href="' + esc(categoryUrl(item.id)) + '">' + esc(item.name) + '</a>' +
                    (children.length ? '<ul>' + children.map(walk).join('') + '</ul>' : '') + '</li>';
            }
            return walk(node);
        }).join('');

        var productLinks = DATA.products.map(function (product) {
            return '<li><a href="' + esc(productUrl(product.id)) + '">' + esc(product.name) + '</a></li>';
        }).join('');

        var totalCategories = 0;
        (function walk(nodes) {
            nodes.forEach(function (node) {
                totalCategories += 1;
                if (node.children) { walk(node.children); }
            });
        })(DATA.categories);

        var body =
            '<section class="page-hero compact" style="background-image:url(\'' + asset('heroDeck.webp') + '\')">' +
            '<div class="page-hero-mask"></div>' +
            '<div class="container page-hero-inner"><h1>产品目录</h1>' +
            '<p>全部 ' + totalCategories + ' 个分类与 ' + DATA.products.length + ' 个产品，点击即可通过统一模板查看。</p></div>' +
            '</section>' +
            '<section class="section sitemap-page"><div class="container sitemap-grid">' +
            '<div><h2 class="block-title">分类目录</h2><ul class="sitemap-list">' + categoryLinks + '</ul></div>' +
            '<div><h2 class="block-title">全部产品</h2><ul class="sitemap-list">' + productLinks + '</ul></div>' +
            '</div></section>';

        return {
            title: '产品目录 - ' + SITE.brand,
            description: SITE.brand + '全部船用设备分类与产品目录。',
            keywords: SITE.seo.keywords,
            bodyClass: 'inner-page',
            body: body
        };
    }

    function renderSimplePage(key) {
        var page = SITE.pages[key];
        var blocks = page.blocks.map(function (block, index) {
            return '<article class="info-card">' +
                '<span class="info-index">' + String(index + 1).padStart(2, '0') + '</span>' +
                '<h2>' + esc(block.title) + '</h2><p>' + esc(block.text) + '</p>' +
                '</article>';
        }).join('');

        var body =
            '<section class="page-hero compact" style="background-image:url(\'' + asset('heroCargo.webp') + '\')">' +
            '<div class="page-hero-mask"></div>' +
            '<div class="container page-hero-inner"><h1>' + esc(page.title) + '</h1><p>' + esc(page.lead) + '</p></div>' +
            '</section>' +
            '<section class="section"><div class="container info-grid">' + blocks + '</div></section>';

        return {
            title: page.title + ' - ' + SITE.brand,
            description: page.lead,
            keywords: page.title + ',' + SITE.seo.keywords,
            bodyClass: 'inner-page',
            body: body
        };
    }

    function renderNotFound(path) {
        var body =
            '<section class="page-hero compact" style="background-image:url(\'' + asset('heroCargo.webp') + '\')">' +
            '<div class="page-hero-mask"></div>' +
            '<div class="container page-hero-inner"><h1>页面不存在</h1>' +
            '<p>没有找到与「' + esc(path || '当前地址') + '」对应的内容，请返回首页或查看产品目录。</p></div>' +
            '</section>' +
            '<section class="section"><div class="container center-action">' +
            '<a class="btn btn-blue" href="#/">返回首页</a> ' +
            '<a class="btn btn-outline-dark" href="' + esc(sitemapUrl()) + '">查看产品目录</a>' +
            '</div></section>';
        return {
            title: '页面不存在 - ' + SITE.brand,
            description: '页面不存在',
            keywords: SITE.seo.keywords,
            bodyClass: 'inner-page',
            body: body
        };
    }

    /* ------------------------------ 路由 ------------------------------ */

    function decodeSafe(value) {
        try { return decodeURIComponent(value); } catch (error) { return value; }
    }

    function parseLegacyPath() {
        var match = location.pathname.match(/(?:^|\/)(category|product)\/([^/]+)\/index\.html$/);
        if (match) { return { name: match[1], id: decodeSafe(match[2]) }; }
        if (/(?:^|\/)sitemap\.html$/.test(location.pathname)) { return { name: 'sitemap' }; }
        return null;
    }

    function parseRoute() {
        var raw = location.hash.replace(/^#/, '');
        if (!raw || raw === '/') {
            return parseLegacyPath() || { name: 'home' };
        }

        var parts = raw.replace(/^\//, '').split('/').filter(Boolean).map(decodeSafe);
        if (!parts.length) { return { name: 'home' }; }

        if (HOME_SECTIONS.indexOf(parts[0]) > -1) {
            return { name: 'home', section: parts[0] };
        }
        if (parts[0] === 'category' && parts[1]) {
            return { name: 'category', id: parts[1] };
        }
        if (parts[0] === 'product' && parts[1]) {
            return { name: 'product', id: parts[1] };
        }
        if (parts[0] === 'sitemap') {
            return { name: 'sitemap' };
        }
        if (SITE.pages[parts[0]]) {
            return { name: 'page', key: parts[0] };
        }
        return { name: 'notfound', path: raw };
    }

    function setPageMeta(page) {
        document.title = page.title || SITE.brand;
        document.getElementById('metaDescription').setAttribute('content', page.description || '');
        document.getElementById('metaKeywords').setAttribute('content', page.keywords || SITE.seo.keywords);
        document.getElementById('jsonLd').textContent = page.jsonLd || '';
        document.body.className = page.bodyClass || '';
    }

    function markActiveNav(route) {
        var activeHash = '#/';
        if (route.name === 'home' && route.section) { activeHash = '#/' + route.section; }
        if (route.name === 'category') { activeHash = categoryUrl(route.id); }
        if (route.name === 'product') {
            var product = DATA.products.filter(function (item) { return item.id === route.id; })[0];
            activeHash = product ? categoryUrl(product.categoryId) : '';
        }
        if (route.name === 'sitemap') { activeHash = sitemapUrl(); }
        if (route.name === 'page') { activeHash = '#/' + route.key; }

        document.querySelectorAll('.nav-large-screen a').forEach(function (link) {
            link.classList.toggle('active', Boolean(activeHash) && link.getAttribute('href') === activeHash);
        });
        if (window.SmallScreenNav) { window.SmallScreenNav.setActive(activeHash); }
    }

    function openCategoryTree(path) {
        path.forEach(function (node) {
            var element = document.querySelector('#catalogTree [data-node="' + node.id + '"]');
            if (element) { element.classList.add('open'); }
        });
    }

    function observeReveals() {
        var items = app.querySelectorAll('.reveal');
        if (!items.length || !('IntersectionObserver' in window)) { return; }
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.05 });
        items.forEach(function (item) { observer.observe(item); });
    }

    function renderRoute() {
        var route = parseRoute();
        var page;

        try {
            if (route.name === 'home') { page = renderHome(); }
            else if (route.name === 'category') {
                var category = DATA.getCategory(route.id);
                page = category ? renderCategory(category) : renderNotFound(route.id);
            } else if (route.name === 'product') {
                var product = DATA.products.filter(function (item) { return item.id === route.id; })[0];
                page = product ? renderProduct(product) : renderNotFound(route.id);
            } else if (route.name === 'sitemap') { page = renderSitemap(); }
            else if (route.name === 'page') { page = renderSimplePage(route.key); }
            else { page = renderNotFound(route.path); }
        } catch (error) {
            console.error('页面渲染失败：', error);
            page = renderNotFound(route.path || route.id);
        }

        app.innerHTML = page.body;
        setPageMeta(page);
        markActiveNav(route);

        var searchOverlay = document.getElementById('searchOverlay');
        if (searchOverlay) { searchOverlay.classList.remove('open'); }
        var header = document.getElementById('siteHeader');
        if (header) { header.classList.remove('mega-open'); }
        var megaMenu = document.getElementById('megaMenu');
        if (megaMenu) { megaMenu.setAttribute('aria-hidden', 'true'); }
        document.querySelectorAll('.nav-large-screen .dropdown-trigger.open').forEach(function (trigger) {
            trigger.classList.remove('open');
            var button = trigger.querySelector('.nav-dropdown-btn');
            if (button) { button.setAttribute('aria-expanded', 'false'); }
        });
        if (window.SmallScreenNav && window.SmallScreenNav.isOpen()) { window.SmallScreenNav.close(); }

        if (route.name === 'category') {
            openCategoryTree(DATA.getPath(route.id));
        }

        observeReveals();

        if (route.name === 'home' && route.section) {
            restoreScrollOnRender = false;
            requestAnimationFrame(function () {
                var target = document.getElementById(route.section);
                if (target) { target.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
            });
        } else if (restoreScrollOnRender && typeof scrollMemory[location.hash] === 'number') {
            restoreScrollOnRender = false;
            var savedY = scrollMemory[location.hash];
            requestAnimationFrame(function () {
                window.scrollTo({ top: savedY, left: 0, behavior: 'instant' });
            });
        } else {
            restoreScrollOnRender = false;
            window.scrollTo(0, 0);
        }
    }

    /* ------------------------------ 交互 ------------------------------ */

    function initGlobalEvents() {
        var header = document.getElementById('siteHeader');
        var navLargeScreen = document.getElementById('mainNavLargeScreen');
        var menuToggle = document.getElementById('menuToggle');
        var megaMenu = document.getElementById('megaMenu');
        var megaGrid = megaMenu.querySelector('.mega-grid');
        var searchOverlay = document.getElementById('searchOverlay');
        var searchInput = document.getElementById('searchInput');
        var searchResults = document.getElementById('searchResults');
        var toTop = document.getElementById('toTop');

        function closeDropdowns(except) {
            document.querySelectorAll('.dropdown-trigger').forEach(function (trigger) {
                if (trigger === except) { return; }
                trigger.classList.remove('open');
                var button = trigger.querySelector('.nav-dropdown-btn');
                if (button) { button.setAttribute('aria-expanded', 'false'); }
            });
        }

        function openMega() {
            closeDropdowns();
            header.classList.add('mega-open');
            megaMenu.setAttribute('aria-hidden', 'false');
            document.querySelectorAll('.mega-trigger .nav-mega-btn').forEach(function (button) {
                button.setAttribute('aria-expanded', 'true');
            });
        }

        function closeMega() {
            header.classList.remove('mega-open');
            megaMenu.setAttribute('aria-hidden', 'true');
            document.querySelectorAll('.mega-trigger .nav-mega-btn').forEach(function (button) {
                button.setAttribute('aria-expanded', 'false');
            });
        }

        menuToggle.addEventListener('click', function () {
            if (window.SmallScreenNav) {
                window.SmallScreenNav.toggle();
                menuToggle.setAttribute('aria-label', window.SmallScreenNav.isOpen() ? '关闭菜单' : '打开菜单');
            }
        });

        // 大屏导航的事件监听
        navLargeScreen.querySelectorAll('.mega-trigger').forEach(function (trigger) {
            var button = trigger.querySelector('.nav-mega-btn');
            trigger.addEventListener('mouseenter', openMega);
            button.addEventListener('click', function (event) {
                event.stopPropagation();
                if (header.classList.contains('mega-open')) { closeMega(); } else { openMega(); }
            });
        });

        navLargeScreen.querySelectorAll('.dropdown-trigger').forEach(function (trigger) {
            var button = trigger.querySelector('.nav-dropdown-btn');
            trigger.addEventListener('mouseenter', function () {
                closeMega();
                closeDropdowns(trigger);
                trigger.classList.add('open');
                button.setAttribute('aria-expanded', 'true');
            });
            trigger.addEventListener('mouseleave', function () {
                trigger.classList.remove('open');
                button.setAttribute('aria-expanded', 'false');
            });
            button.addEventListener('click', function (event) {
                event.stopPropagation();
                var opened = !trigger.classList.contains('open');
                closeDropdowns(trigger);
                closeMega();
                trigger.classList.toggle('open', opened);
                button.setAttribute('aria-expanded', opened ? 'true' : 'false');
            });
        });

        header.addEventListener('mouseleave', function () {
            closeMega();
            closeDropdowns();
        });

        megaGrid.addEventListener('click', function (event) {
            var toggle = event.target.closest('.mega-toggle');
            if (toggle) {
                event.preventDefault();
                toggle.closest('.mega-item').classList.toggle('open');
                return;
            }
            if (event.target.closest('.mega-link')) { closeMega(); }
        });

        // 小屏侧边目录：交互由独立组件负责
        if (window.SmallScreenNav) {
            window.SmallScreenNav.bind({
                onNavigate: function () {
                    closeMega();
                    closeDropdowns();
                    menuToggle.setAttribute('aria-label', '打开菜单');
                }
            });
        }

        function renderResult(product) {
            return '<a class="search-result" href="' + esc(productUrl(product.id)) + '">' +
                '<img src="' + esc(imageSrc(product.image)) + '" alt="' + esc(product.name) + '" onerror="this.src=\'' + esc(SITE.fallbackImage) + '\'">' +
                '<div class="search-result-info">' +
                '<div class="search-result-path">' + esc(DATA.getPathNames(product.categoryId).join(' / ')) + '</div>' +
                '<h4>' + esc(product.name) + '　<span>' + esc(product.subject) + '</span></h4>' +
                '<p>' + esc(product.description) + '</p>' +
                '</div>' +
                '</a>';
        }

        function runSearch() {
            var query = searchInput.value.trim();
            if (!query) {
                searchResults.innerHTML = '<div class="search-idle">请输入关键词开始搜索，例如：液压泵、蝶阀、救生艇。</div>';
                return;
            }
            var found = DATA.searchProducts(query, 30);
            searchResults.innerHTML = found.length
                ? found.map(renderResult).join('')
                : '<div class="search-empty">没有找到匹配的产品，试试更简短的关键词。</div>';
        }

        function openSearch() {
            searchOverlay.classList.add('open');
            searchInput.value = '';
            runSearch();
            searchInput.focus();
        }

        function closeSearch() {
            searchOverlay.classList.remove('open');
        }

        document.querySelectorAll('.search-trigger').forEach(function (button) {
            button.addEventListener('click', openSearch);
        });

        searchInput.addEventListener('input', runSearch);

        document.addEventListener('click', function (event) {
            var close = event.target.closest('[data-close]');
            if (close && close.getAttribute('data-close') === 'searchOverlay') { closeSearch(); }
            if (event.target.closest('.nav a')) {
                closeNav();
                menuToggle.setAttribute('aria-label', '打开菜单');
                closeMega();
                closeDropdowns();
            }
        });

        searchOverlay.addEventListener('click', function (event) {
            if (event.target === searchOverlay) { closeSearch(); }
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') { closeSearch(); closeMega(); closeDropdowns(); closeNav(); }
        });

        app.addEventListener('click', function (event) {
            var backLink = event.target.closest('[data-history-back]');
            if (backLink) {
                event.preventDefault();
                if (internalNavCount > 0 && window.history.length > 1) {
                    window.history.back();
                } else {
                    location.hash = backLink.getAttribute('href') || '#/';
                }
                return;
            }
            var toggle = event.target.closest('.tree-toggle');
            if (toggle) {
                var node = toggle.closest('.tree-node');
                if (node) { node.classList.toggle('open'); }
            }
        });

        window.addEventListener('scroll', function () {
            scrollMemory[location.hash] = window.scrollY;
            toTop.classList.toggle('show', window.scrollY > 500);
        });

        toTop.addEventListener('click', function () {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });

        runSearch();
    }

    /* ------------------------------ 启动 ------------------------------ */

    function init() {
        if (!DATA || !SITE) {
            app.innerHTML = '<section class="section"><div class="container">内容数据加载失败，请检查 data/catalog.js。</div></section>';
            return;
        }

        renderHeader();
        renderFooter();
        renderSearchOverlay();
        initGlobalEvents();

        window.addEventListener('popstate', function () {
            restoreScrollOnRender = true;
        });
        window.addEventListener('hashchange', function () {
            internalNavCount += 1;
            renderRoute();
        });
        renderRoute();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
