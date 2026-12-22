/**
 * 小屏侧边目录组件（独立于大屏 .nav）
 *
 * 职责：
 * 1. render(catalog, site) 输出完整的小屏菜单 DOM（抽屉 + 遮罩 + 多级分类树）。
 * 2. bind(options) 绑定展开/收起、关闭、导航等交互。
 * 3. open() / close() / toggle() / setActive(hash) 供主入口调用。
 *
 * 小屏菜单使用独立的 .small-nav-* 类名，不依赖大屏 .nav 的 DOM 结构与样式。
 */
(function (global) {
    'use strict';

    var state = {
        bound: false,
        onNavigate: null,
        lastFocused: null
    };

    function esc(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
        });
    }

    function categoryUrl(id) {
        return '#/category/' + encodeURIComponent(id);
    }

    function renderChevron() {
        return '<span class="small-nav-chevron" aria-hidden="true">▾</span>';
    }

    /** 递归渲染分类节点，层级数不限 */
    function renderCategoryNode(node) {
        var children = node.children || [];
        return '<div class="small-nav-node' + (children.length ? '' : ' is-leaf') + '">' +
            '<div class="small-nav-row">' +
                '<a class="small-nav-link" href="' + esc(categoryUrl(node.id)) + '">' + esc(node.name) + '</a>' +
                (children.length
                    ? '<button class="small-nav-expand" type="button" aria-expanded="false" aria-label="展开' + esc(node.name) + '">' + renderChevron() + '</button>'
                    : '') +
            '</div>' +
            (children.length
                ? '<div class="small-nav-children">' + children.map(renderCategoryNode).join('') + '</div>'
                : '') +
        '</div>';
    }

    function renderMegaGroup(item, catalog) {
        return '<section class="small-nav-group">' +
            '<button class="small-nav-group-toggle" type="button" aria-expanded="false">' +
                '<span>' + esc(item.label) + '</span>' + renderChevron() +
            '</button>' +
            '<div class="small-nav-panel">' +
                '<a class="small-nav-all" href="#/sitemap">查看全部产品目录</a>' +
                '<div class="small-nav-tree">' + (catalog.categories || []).map(renderCategoryNode).join('') + '</div>' +
            '</div>' +
        '</section>';
    }

    function renderDropdownGroup(item) {
        var links = (item.items || []).map(function (link) {
            return '<a class="small-nav-panel-link" href="' + esc(link.href) + '">' + esc(link.label) + '</a>';
        }).join('');
        return '<section class="small-nav-group">' +
            '<button class="small-nav-group-toggle" type="button" aria-expanded="false">' +
                '<span>' + esc(item.label) + '</span>' + renderChevron() +
            '</button>' +
            '<div class="small-nav-panel">' + links + '</div>' +
        '</section>';
    }

    function renderItem(item, catalog) {
        if (item.mega) { return renderMegaGroup(item, catalog); }
        if (item.dropdown) { return renderDropdownGroup(item); }
        return '<a class="small-nav-top-link" href="' + esc(item.href) + '">' + esc(item.label) + '</a>';
    }

    /**
     * 生成小屏菜单完整 DOM
     * @param {Object} catalog window.CATALOG
     * @param {Object} site window.SITE
     */
    function render(catalog, site) {
        var items = (site && site.nav) || [];
        return '<div class="small-nav-mask" id="smallNavMask"></div>' +
            '<aside class="small-nav" id="smallNav" aria-hidden="true" aria-label="小屏产品目录">' +
                '<div class="small-nav-head">' +
                    '<span class="small-nav-title">产品目录</span>' +
                    '<button class="small-nav-close" id="smallNavClose" type="button" aria-label="关闭菜单">×</button>' +
                '</div>' +
                '<nav class="small-nav-body" aria-label="小屏主导航">' +
                    items.map(function (item) { return renderItem(item, catalog); }).join('') +
                '</nav>' +
            '</aside>';
    }

    function getDrawer() { return document.getElementById('smallNav'); }
    function getMask() { return document.getElementById('smallNavMask'); }

    function collapseAll(drawer) {
        drawer.querySelectorAll('.small-nav-group.open').forEach(function (group) {
            group.classList.remove('open');
            var button = group.querySelector('.small-nav-group-toggle');
            if (button) { button.setAttribute('aria-expanded', 'false'); }
        });
        drawer.querySelectorAll('.small-nav-node.open').forEach(function (node) {
            node.classList.remove('open');
            var button = node.querySelector('.small-nav-row .small-nav-expand');
            if (button) { button.setAttribute('aria-expanded', 'false'); }
        });
    }

    function expandToActive(drawer) {
        var active = drawer.querySelector('a.active');
        if (!active) { return; }

        var node = active.closest('.small-nav-node');
        while (node) {
            node.classList.add('open');
            var expand = node.querySelector(':scope > .small-nav-row > .small-nav-expand');
            if (expand) { expand.setAttribute('aria-expanded', 'true'); }
            var parent = node.parentElement;
            node = parent ? parent.closest('.small-nav-node') : null;
        }

        var group = active.closest('.small-nav-group');
        if (!group) { return; }
        drawer.querySelectorAll('.small-nav-group.open').forEach(function (other) {
            if (other === group) { return; }
            other.classList.remove('open');
            var otherButton = other.querySelector('.small-nav-group-toggle');
            if (otherButton) { otherButton.setAttribute('aria-expanded', 'false'); }
        });
        group.classList.add('open');
        var groupButton = group.querySelector('.small-nav-group-toggle');
        if (groupButton) { groupButton.setAttribute('aria-expanded', 'true'); }
    }

    function open() {
        var drawer = getDrawer();
        var mask = getMask();
        if (!drawer) { return; }
        state.lastFocused = document.activeElement;
        drawer.classList.add('open');
        drawer.setAttribute('aria-hidden', 'false');
        expandToActive(drawer);
        if (mask) { mask.classList.add('show'); }
        document.body.style.overflow = 'hidden';
        var closeButton = drawer.querySelector('.small-nav-close');
        if (closeButton && typeof closeButton.focus === 'function') { closeButton.focus(); }
    }

    function close() {
        var drawer = getDrawer();
        var mask = getMask();
        if (drawer) {
            collapseAll(drawer);
            drawer.classList.remove('open');
            drawer.setAttribute('aria-hidden', 'true');
        }
        if (mask) { mask.classList.remove('show'); }
        document.body.style.overflow = '';
        if (state.lastFocused && typeof state.lastFocused.focus === 'function') {
            state.lastFocused.focus();
        }
        state.lastFocused = null;
    }

    function isOpen() {
        var drawer = getDrawer();
        return Boolean(drawer && drawer.classList.contains('open'));
    }

    function toggle() {
        if (isOpen()) { close(); } else { open(); }
    }

    /** 根据当前路由 hash 标记激活项，并展开激活项所在路径 */
    function setActive(hash) {
        var drawer = getDrawer();
        if (!drawer) { return; }
        drawer.querySelectorAll('a').forEach(function (link) {
            link.classList.toggle('active', Boolean(hash) && link.getAttribute('href') === hash);
        });
        drawer.querySelectorAll('.small-nav-group').forEach(function (group) {
            group.classList.toggle('has-active', Boolean(group.querySelector('a.active')));
        });
        expandToActive(drawer);
    }

    /** 绑定小屏菜单交互，只执行一次 */
    function bind(options) {
        state.onNavigate = options && options.onNavigate;

        if (state.bound) { return; }
        var drawer = getDrawer();
        if (!drawer) { return; }

        drawer.addEventListener('click', function (event) {
            var closeButton = event.target.closest('.small-nav-close');
            if (closeButton) {
                close();
                return;
            }

            var groupToggle = event.target.closest('.small-nav-group-toggle');
            if (groupToggle) {
                var group = groupToggle.closest('.small-nav-group');
                var willOpen = !group.classList.contains('open');
                drawer.querySelectorAll('.small-nav-group.open').forEach(function (other) {
                    if (other === group) { return; }
                    other.classList.remove('open');
                    var otherButton = other.querySelector('.small-nav-group-toggle');
                    if (otherButton) { otherButton.setAttribute('aria-expanded', 'false'); }
                });
                group.classList.toggle('open', willOpen);
                groupToggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
                return;
            }

            var expandButton = event.target.closest('.small-nav-expand');
            if (expandButton) {
                event.preventDefault();
                var node = expandButton.closest('.small-nav-node');
                var opened = !node.classList.contains('open');
                node.classList.toggle('open', opened);
                expandButton.setAttribute('aria-expanded', opened ? 'true' : 'false');
                return;
            }

            var link = event.target.closest('a');
            if (link) {
                close();
                if (typeof state.onNavigate === 'function') { state.onNavigate(link); }
            }
        });

        var mask = getMask();
        if (mask) { mask.addEventListener('click', close); }

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && isOpen()) { close(); }
        });

        window.addEventListener('resize', function () {
            if (window.innerWidth > 1024 && isOpen()) { close(); }
        });

        state.bound = true;
    }

    global.SmallScreenNav = {
        render: render,
        bind: bind,
        open: open,
        close: close,
        toggle: toggle,
        isOpen: isOpen,
        setActive: setActive
    };
})(window);
