(function () {
    var root = document.getElementById('wira-admin-app');
    if (!root) {
        return;
    }

    var data = window.WiratElementorKitAdmin || {};
    var EXTENDED_LICENSE_ACTIVE = !!data.extendedLicenseActive;
    var GET_ALL_ACCESS_URL = data.getAllAccessUrl || 'https://wiratheme.com/wirakit/wira-extended/';
    var SUPPORT_URL = 'https://wiratheme.com/contact-us/';
    var TEMPLATE_IMPORTER_AUTO_INSTALL_ENABLED = !!data.templateImporterAutoInstallEnabled;

    var state = {
        path: normalizePath(data.path || (root.dataset ? root.dataset.path : 'starter-template')),
        extendedLicenseActive: EXTENDED_LICENSE_ACTIVE,
        templateImporter: {
            loading: false,
            loaded: false,
            errorMessage: '',
            activeTab: 'full-import',
            fullImportMessage: '',
            fullImportRunning: false,
            fullImportConfirmOpen: false,
            fullImportPendingInputId: '',
            fullImportPendingFileName: '',
            fullImportPendingFile: null,
            fullImportPendingKitId: 0,
            fullImportPendingRemoteSlug: '',
            fullImportPendingFeatures: [],
            fullImportPendingWhatImport: [],
            fullImportCancelConfirmOpen: false,
            fullImportAwaitingPluginStep: false,
            fullImportCompleted: false,
            fullImportProgress: {
                phase: 'idle',
                label: '',
                current: 0,
                total: 0
            },
            uploading: false,
            kits: [],
            selectedKitId: 0,
            templatesLoading: false,
            templatesLoaded: false,
            templatesError: '',
            templates: [],
            requiredPlugins: [],
            elementorSettings: {
                disable_default_colors: true,
                disable_default_fonts: true
            },
            actionLoadingId: '',
            importingAll: false,
            installingRequiredPlugins: false,
            installModalOpen: false,
            installModalError: '',
            installModalSelections: {},
            switchToWiraTheme: !!data.shouldSwitchToWiraThemeForFullImport,
            disableElementorDefaultColors: true,
            disableElementorDefaultFonts: true,
            autoInstallEnabled: TEMPLATE_IMPORTER_AUTO_INSTALL_ENABLED,
            remoteLoading: false,
            remoteLoaded: false,
            remoteError: '',
            remoteKits: [],
            browseSearch: '',
            browsePricingFilter: 'all',
            browsePage: 1,
            fullRemoteLoading: false,
            fullRemoteLoaded: false,
            fullRemoteError: '',
            fullRemoteKits: [],
            fullImportBrowseSearch: '',
            fullImportPricingFilter: 'all',
            fullImportPage: 1,
            fullImportCoreFilterOpen: false,
            fullImportCoreFilters: {
                landingPageTemplate: false,
                fullyCmsTemplate: false,
                reusableComponents: false,
                elementorContainer: false,
                elementorAtomic: false
            }
        }
    };

    function normalizePath(path) {
        if (path === 'starter-template' || path === 'template-kit' || path === 'template-importer') {
            return 'starter-template';
        }
        return 'dashboard';
    }

    function escapeHtml(value) {
        return String(value || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    function getPricingSortRank(kit) {
        var pricingType = String(kit && kit.pricing_type ? kit.pricing_type : 'free').toLowerCase();
        if (pricingType !== 'subscribe') {
            return 0;
        }
        if (isTruthyFeature(kit && kit.wira_cpt_api_new_badge)) {
            return 1;
        }
        if (
            isTruthyFeature(kit && kit.fully_cms_template)
        ) {
            return 2;
        }
        return 3;
    }

    function sortKitsFreeFirst(kits) {
        return (Array.isArray(kits) ? kits : []).map(function (kit, index) {
            return {
                kit: kit,
                index: index
            };
        }).sort(function (a, b) {
            var rankDiff = getPricingSortRank(a.kit) - getPricingSortRank(b.kit);
            return rankDiff || (a.index - b.index);
        }).map(function (item) {
            return item.kit;
        });
    }

    function isTruthyFeature(value) {
        return value === true || value === 1 || value === '1' || value === 'yes' || value === 'on' || value === 'true';
    }

    function paginateItems(items, page, perPage) {
        var list = Array.isArray(items) ? items : [];
        var totalPages = Math.max(1, Math.ceil(list.length / perPage));
        var currentPage = Math.max(1, Math.min(parseInt(page || 1, 10) || 1, totalPages));
        var start = (currentPage - 1) * perPage;

        return {
            items: list.slice(start, start + perPage),
            currentPage: currentPage,
            totalPages: totalPages,
            totalItems: list.length
        };
    }

    function renderTemplatePagination(kind, pageData) {
        if (!pageData || pageData.totalPages <= 1) {
            return '';
        }

        var pages = [];
        for (var page = 1; page <= pageData.totalPages; page += 1) {
            pages.push(
                '<button type="button" class="wira-template-page-button ' + (page === pageData.currentPage ? 'is-active' : '') + '" data-ti-page="' + escapeHtml(kind) + '" data-ti-page-number="' + String(page) + '">' + String(page) + '</button>'
            );
        }

        return [
            '<div class="wira-template-pagination" aria-label="Template pagination">',
            '<button type="button" class="wira-template-page-button" data-ti-page="' + escapeHtml(kind) + '" data-ti-page-number="' + String(pageData.currentPage - 1) + '" ' + (pageData.currentPage <= 1 ? 'disabled' : '') + '>&lsaquo;</button>',
            pages.join(''),
            '<button type="button" class="wira-template-page-button" data-ti-page="' + escapeHtml(kind) + '" data-ti-page-number="' + String(pageData.currentPage + 1) + '" ' + (pageData.currentPage >= pageData.totalPages ? 'disabled' : '') + '>&rsaquo;</button>',
            '</div>'
        ].join('');
    }

    function renderTemplateBadges(kit) {
        var badges = [];
        if (kit && kit.wira_cpt_api_new_badge) {
            badges.push('<span class="wira-template-badge wira-template-new-badge">New</span>');
        }
        if (kit && isTruthyFeature(kit.fully_cms_template)) {
            badges.push('<span class="wira-template-badge wira-template-cms-ready-badge">CMS Ready</span>');
        }
        if (kit && kit.wira_cpt_api_elementor_pro) {
            badges.push('<span class="wira-template-badge wira-template-elementor-pro-badge">Elementor PRO</span>');
        }
        if (kit && kit.wira_cpt_api_new_update) {
            badges.push('<span class="wira-template-badge wira-template-new-update-badge">New Update</span>');
        }
        if (kit && kit.wira_cpt_api_landing_badge) {
            badges.push('<span class="wira-template-badge wira-template-new-update-badge">One Page</span>');
        }
        if (kit && !kit.wira_cpt_api_landing_badge) {
            badges.push('<span class="wira-template-badge wira-template-new-update-badge">Full Page</span>');
        }
        return badges.join('');
    }

    function renderInstallTemplateIcon() {
        return '<svg class="wira-button-svg-icon" xmlns="http://www.w3.org/2000/svg" height="16" width="20" viewBox="0 0 640 512" aria-hidden="true" focusable="false"><path d="M144 480C64.5 480 0 415.5 0 336c0-62.8 40.2-116.2 96.2-135.9C112.3 122.1 181.3 64 264 64c68.6 0 127.7 40.8 154.3 99.5C432.2 155.9 448.1 152 464 152c97.2 0 176 78.8 176 176s-78.8 176-176 176H144zm214.6-245.7c-12.5-12.5-32.8-12.5-45.3 0l-80 80c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L304 334.1V416c0 17.7 14.3 32 32 32s32-14.3 32-32v-81.9l25.4 25.4c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3l-80-80z"></path></svg>';
    }

    function setAdminPath(path, push) {
        var normalized = normalizePath(path);
        var url = new URL(window.location.href);
        var adminPageSlug = data.adminPageSlug || 'wira-templates';

        if (normalized === 'dashboard') {
            url.searchParams.set('page', adminPageSlug);
            url.searchParams.delete('path');
        } else {
            url.searchParams.set('page', adminPageSlug);
            url.searchParams.set('path', normalized);
        }

        if (push !== false) {
            window.history.pushState({ path: normalized }, '', url.toString());
        }
    }

    function getKnownAdminPageSlugs() {
        var current = data.adminPageSlug || 'wira-templates';
        var fallbacks = ['wira-templates', 'wira-theme'];
        var all = [current].concat(fallbacks).filter(Boolean);
        var unique = [];
        all.forEach(function (slug) {
            if (unique.indexOf(slug) === -1) {
                unique.push(slug);
            }
        });
        return unique;
    }

    function getPathFromHref(href) {
        try {
            var knownSlugs = getKnownAdminPageSlugs();
            var url = new URL(href, window.location.origin);
            var page = url.searchParams.get('page');
            if (page) {
                for (var i = 0; i < knownSlugs.length; i++) {
                    var slug = knownSlugs[i];
                    if (page.indexOf(slug + '&path=') === 0) {
                        return normalizePath(page.split('&path=')[1] || 'dashboard');
                    }
                }
            }
            if (!page || knownSlugs.indexOf(page) === -1) {
                return null;
            }
            return normalizePath(url.searchParams.get('path') || 'dashboard');
        } catch (error) {
            return null;
        }
    }

    function syncSidebarActive(path) {
        var adminPageSlug = data.adminPageSlug || 'wira-templates';
        var knownSlugs = getKnownAdminPageSlugs();
        var topLevel = document.getElementById('toplevel_page_' + adminPageSlug);
        if (!topLevel) {
            return;
        }

        topLevel.classList.add('wp-has-current-submenu', 'wp-menu-open', 'current');
        topLevel.querySelectorAll('.wp-submenu a[href*="page="]').forEach(function (link) {
            var href = String(link.href || '');
            var isRelated = knownSlugs.some(function (slug) {
                return href.indexOf('page=' + slug) !== -1;
            });
            if (!isRelated) {
                return;
            }
            var item = link.closest('li');
            var active = getPathFromHref(link.href) === path;
            if (item) {
                item.classList.toggle('current', active);
            }
            if (active) {
                link.setAttribute('aria-current', 'page');
            } else {
                link.removeAttribute('aria-current');
            }
        });
    }

    function renderDashboardView() {
        var starterTemplateHref = data.templateKitUrl || data.templateImporterUrl || '#';
        return [
            '<div class="wira-admin-panel">',
            '<div class="panel-row">',
            '<div class="panel-column">',
            '<div class="panel-wrapper featured">',
            '<div class="subheading-dashboard">',
            '<strong>' + escapeHtml(data.themeName || data.pluginName || 'Wira Theme') + ' Theme</strong>',
            '<span>Version ' + escapeHtml(data.themeVersion || data.pluginVersion || '') + '</span>',
            '</div>',
            '<p>Wira is a lightweight, SEO-friendly multipurpose WordPress theme built for business websites, fully compatible with Elementor and Gutenberg. Designed for speed, responsiveness, and easy customization, Wira includes a sticky header, transparent overlay header, off-canvas mobile menu, smooth scroll-to-top button, and modern responsive layout.</p>',
            '</div>',
            '<div class="panel-column-hz">',
            '<div class="panel-wrapper featured enjoy">',
            '<span class="dashicons dashicons-art"></span>',
            '<h5>Starter Templates</h5>',
            '<p>Build site faster using Starter Templates, just import and settings.</p>',
            '<button href="' + escapeHtml(starterTemplateHref) + '" class="button wira-admin-btn-text" data-route="starter-template">Starter Template<span class="dashicons dashicons-arrow-right-alt margin-left-7"></span></button>',
            '</div>',
            '<div class="panel-wrapper featured enjoy">',
            '<span class="dashicons dashicons-admin-customizer"></span>',
            '<h5>Wira Customizer</h5>',
            '<p>Customize your site layout, colors, typography, and more from the Customizer.</p>',
            '<a href="' + escapeHtml(getAdminBaseUrl() + 'customize.php?autofocus%5Bpanel%5D=wira_panel') + '" class="button wira-admin-btn-text">Open Customizer<span class="dashicons dashicons-arrow-right-alt margin-left-7"></span></a>',
            '</div>',
            '<div class="panel-wrapper featured enjoy">',
            '<span class="dashicons dashicons-format-image"></span>',
            '<h5>Site Logo</h5>',
            '<p>Upload or change your logo and update the site identity settings.</p>',
            '<a href="' + escapeHtml(getAdminBaseUrl() + 'customize.php?autofocus%5Bcontrol%5D=custom_logo') + '" class="button wira-admin-btn-text">Change Logo<span class="dashicons dashicons-arrow-right-alt margin-left-7"></span></a>',
            '</div>',
            '</div>',
            '</div>',
            '<div class="panel-column-5">',
            renderCustomService(),
            '</div>',
            '</div>',
            '</div>'
        ].join('');
    }

    function getTemplateImporterKitById(id) {
        var kits = state.templateImporter.kits || [];
        for (var i = 0; i < kits.length; i++) {
            if (String(kits[i].id) === String(id)) {
                return kits[i];
            }
        }
        return null;
    }

    function getTemplateTypeBadgeLabel(type) {
        if (!type) {
            return 'template';
        }
        return String(type).replace(/-/g, ' ');
    }

    function isTargetWiraThemeActive() {
        return !!data.targetWiraThemeActive;
    }

    function shouldShowWiraThemeSwitchChecklistRow() {
        return !!data.wiraThemeActiveForFullImport;
    }

    function renderActivatedWiraThemeChecklistRow() {
        if (!shouldShowWiraThemeSwitchChecklistRow()) {
            return '';
        }

        var active = isTargetWiraThemeActive();
        var canSwitch = !!data.canSwitchToWiraTheme;
        var checked = active || !!state.templateImporter.switchToWiraTheme;
        var installed = !!data.targetWiraThemeInstalled;
        var activeTheme = data.activeThemeName || data.activeThemeSlug || data.activeTemplateSlug || 'Current theme';
        var status = active
            ? 'Activated Wira Theme'
            : (checked ? (installed ? 'Will activate Wira Theme' : 'Will install and activate Wira Theme') : (canSwitch ? 'Not selected' : 'Wira Theme is not installed or cannot be activated. Active: ' + activeTheme));

        return [
            '<label class="wira-ti-plugin-check-row">',
            '<input type="checkbox" data-ti-wira-theme-active="1" ' + (checked ? 'checked' : '') + ' ' + ((active || !canSwitch || state.templateImporter.installingRequiredPlugins) ? 'disabled' : '') + '>',
            '<span class="wira-ti-plugin-check-text">',
            '<strong>Activated Wira Theme</strong>',
            '<small>' + escapeHtml(status) + '</small>',
            '</span>',
            '</label>'
        ].join('');
    }

    function getAdminBaseUrl() {
        var ajaxUrl = data.ajaxUrl || window.ajaxurl || '';
        if (typeof ajaxUrl !== 'string' || !ajaxUrl) {
            return '/wp-admin/';
        }
        return ajaxUrl.replace(/admin-ajax\.php.*$/i, '');
    }

    function getTemplateEditElementorUrl(templateId) {
        return getAdminBaseUrl() + 'post.php?post=' + encodeURIComponent(String(templateId || 0)) + '&action=elementor';
    }

    function renderTemplateImporterTabButtons() {
        var activeTab = state.templateImporter.activeTab;
        var elementorKitsIcon = [
            '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 32 32" class="wira-inline-icon">',
            '<path d="M16,0C7.1634375,0,0,7.1634375,0,16s7.1634375,16,16,16c8.8365429687,0,16-7.1634375,16-16S24.8365429687,0,16,0ZM11.2,24h-3.2V8h3.2v16ZM24,24h-9.6v-3.2h9.6v3.2ZM24,17.598125h-9.6v-3.2h9.6v3.2ZM24,11.2h-9.6v-3.2h9.6v3.2Z"/></svg>'
        ].join('');
        return [
            '<div class="wira-template-builder-tabs">',
            '<h6>Starter Templates</h6>',
            '<button type="button" class="wira-template-builder-tab accent-text ', activeTab === 'full-import' ? 'is-active' : '', '" data-ti-tab="full-import"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-lucide="layout" aria-hidden="true" class="lucide lucide-layout"><rect width="18" height="18" x="3" y="3" rx="2"></rect><path d="M3 9h18"></path><path d="M9 21V9"></path></svg>Full Site Templates</button>',
            '<button type="button" class="wira-template-builder-tab accent-text ', activeTab === 'browse-demo' ? 'is-active' : '', '" data-ti-tab="browse-demo"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-lucide="layers" aria-hidden="true" class="lucide lucide-layers"><path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"></path><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"></path><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"></path></svg>Elementor Kits</button>',
            '<button type="button" class="wira-template-builder-tab accent-text ', activeTab === 'imported-template' ? 'is-active' : '', '" data-ti-tab="imported-template"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-lucide="download-cloud" aria-hidden="true" class="lucide lucide-download-cloud"><path d="M12 13v8l-4-4"></path><path d="m12 21 4-4"></path><path d="M4.393 15.269A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.436 8.284"></path></svg>Imported Kits</button>',
            '<button type="button" class="wira-template-builder-tab accent-text ' + (activeTab === 'import-template' ? 'is-active' : '') + '" data-ti-tab="import-template"><svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-lucide="plus-circle" aria-hidden="true" class="lucide lucide-plus-circle"><circle cx="12" cy="12" r="10"></circle><path d="M8 12h8"></path><path d="M12 8v8"></path></svg>Import Custom Kit</button>',
            '</div>'
        ].join('');
    }

    function renderCustomService() {
        return [
            '<div class="wira-custom-service-card-bg">',
                '<div class="wira-custom-service-card">',

                    '<h5>Need a Custom WordPress Projects?</h5>',

                    '<p>',
                        'Go beyond templates. We design and develop fast, modern, and fully customized ',
                        'WordPress websites tailored to your business needs.',
                    '</p>',

                    '<ul class="wira-custom-service-list">',
                        '<li>✓ Full Website Creation</li>',
                        '<li>✓ WordPress Custom Theme</li>',
                        '<li>✓ Elementor Addons Custom Plugin</li>',
                        '<li>✓ WordPress Woocommerce</li>',
                    '</ul>',

                    '<a href="https://wiratheme.com/request-customization/" target="_blank" class="button wira-button-upgrade">', 
                        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640"><!--!Font Awesome Free v7.3.0 by @fontawesome - https://fontawesome.com License - https://fontawesome.com/license/free Copyright 2026 Fonticons, Inc.--><path d="M432.5 82.3L382.4 132.4L507.7 257.7L557.8 207.6C579.7 185.7 579.7 150.3 557.8 128.4L511.7 82.3C489.8 60.4 454.4 60.4 432.5 82.3zM343.3 161.2L342.8 161.3L198.7 204.5C178.8 210.5 163 225.7 156.4 245.5L67.8 509.8C64.9 518.5 65.9 528 70.3 535.8L225.7 380.4C224.6 376.4 224.1 372.3 224.1 368C224.1 341.5 245.6 320 272.1 320C298.6 320 320.1 341.5 320.1 368C320.1 394.5 298.6 416 272.1 416C267.8 416 263.6 415.4 259.7 414.4L104.3 569.7C112.1 574.1 121.5 575.1 130.3 572.2L394.6 483.6C414.3 477 429.6 461.2 435.6 441.3L478.8 297.2L478.9 296.7L343.4 161.2z"/></svg>',
                        'Request Customization',
                    '</a>',

                '</div>',
            '</div>'
        ].join('');
    }

    function renderTemplateImporterUploadTab() {
        return [
            '<div class="wira-template-builder-toolbar">',
            '<h4>Import Template Kit</h4>',
            '</div>',
            state.templateImporter.errorMessage ? '<p class="wira-error-text">' + escapeHtml(state.templateImporter.errorMessage) + '</p>' : '',
            '<p>Upload a .zip template kit file, then manage and import templates from the Imported Template tab.</p>',
            '<label class="wira-custom-file-upload" for="wira-ti-upload-file">',
            '<div class="wira-custom-file-upload-icon">',
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 1C9.73478 1 9.48043 1.10536 9.29289 1.29289L3.29289 7.29289C3.10536 7.48043 3 7.73478 3 8V20C3 21.6569 4.34315 23 6 23H7C7.55228 23 8 22.5523 8 22C8 21.4477 7.55228 21 7 21H6C5.44772 21 5 20.5523 5 20V9H10C10.5523 9 11 8.55228 11 8V3H18C18.5523 3 19 3.44772 19 4V9C19 9.55228 19.4477 10 20 10C20.5523 10 21 9.55228 21 9V4C21 2.34315 19.6569 1 18 1H10ZM9 7H6.41421L9 4.41421V7ZM14 15.5C14 14.1193 15.1193 13 16.5 13C17.8807 13 19 14.1193 19 15.5V16V17H20C21.1046 17 22 17.8954 22 19C22 20.1046 21.1046 21 20 21H13C11.8954 21 11 20.1046 11 19C11 17.8954 11.8954 17 13 17H14V16V15.5ZM16.5 11C14.142 11 12.2076 12.8136 12.0156 15.122C10.2825 15.5606 9 17.1305 9 19C9 21.2091 10.7909 23 13 23H20C22.2091 23 24 21.2091 24 19C24 17.1305 22.7175 15.5606 20.9844 15.122C20.7924 12.8136 18.858 11 16.5 11Z" fill-rule="evenodd" clip-rule="evenodd"></path></svg>',
            '</div>',
            '<div class="wira-custom-file-upload-text"><span>Click to upload ZIP</span></div>',
            '<input id="wira-ti-upload-file" type="file" accept=".zip,application/zip,application/x-zip-compressed">',
            '</label>',
            state.templateImporter.uploading ? '<p>Uploading ZIP...</p>' : ''
        ].join('');
    }

    function renderTemplateImporterFullImportTab() {
        return [
            '<div class="wira-template-builder-toolbar imported-tkit">',
            '<h4>One Click Template Installation <span class="dashicons dashicons-editor-help wira-inline-tooltip" title="Just One click Installation. This will automatic import templates, template builder assignments, forms, menus, and front page settings." aria-label="Full Site Template info"></span></h4>',
            '<button type="button" class="button wira-button-secondary" data-ti-full-browse-refresh="1">Refresh</button>',
            '</div>',
            '<div class="wira-search-filter-row">',
            '<div class="wira-full-import-search-tools">',
            '<div class="wira-search-group">',
            '<svg class="wira-search-icon" aria-hidden="true" viewBox="0 0 24 24"><g><path d="M21.53 20.47l-3.66-3.66C19.195 15.24 20 13.214 20 11c0-4.97-4.03-9-9-9s-9 4.03-9 9 4.03 9 9 9c2.215 0 4.24-.804 5.808-2.13l3.66 3.66c.147.146.34.22.53.22s.385-.073.53-.22c.295-.293.295-.767.002-1.06zM3.5 11c0-4.135 3.365-7.5 7.5-7.5s7.5 3.365 7.5 7.5-3.365 7.5-7.5 7.5-7.5-3.365-7.5-7.5z"></path></g></svg>',
            '<input type="search" class="wira-search-input" value="' + escapeHtml(state.templateImporter.fullImportBrowseSearch || '') + '" placeholder="Search template..." data-ti-search-full-import="1">',
            '</div>',
            renderFullImportCoreFilter(),
            '</div>',
            '<div class="wira-filter-group">',
            '<div class="wira-radio-inputs" role="radiogroup" aria-label="Pricing filter">',
            '<label class="wira-radio">',
            '<input type="radio" name="wira-pricing-full-import" value="all" data-ti-filter-full-import="1" ' + ((state.templateImporter.fullImportPricingFilter || 'all') === 'all' ? 'checked' : '') + '>',
            '<span class="name">All</span>',
            '</label>',
            '<label class="wira-radio">',
            '<input type="radio" name="wira-pricing-full-import" value="free" data-ti-filter-full-import="1" ' + ((state.templateImporter.fullImportPricingFilter || 'all') === 'free' ? 'checked' : '') + '>',
            '<span class="name">Free</span>',
            '</label>',
            '<label class="wira-radio">',
            '<input type="radio" name="wira-pricing-full-import" value="subscribe" data-ti-filter-full-import="1" ' + ((state.templateImporter.fullImportPricingFilter || 'all') === 'subscribe' ? 'checked' : '') + '>',
            '<span class="name">Paid</span>',
            '</label>',
            '</div>',
            '</div>',
            '</div>',
            renderTemplateImporterFullImportBrowseGrid()
        ].join('');
    }

    function renderFullImportCoreFilter() {
        var filters = state.templateImporter.fullImportCoreFilters || {};
        var hasActiveFilter = !!(filters.fullyCmsTemplate || filters.landingPageTemplate || filters.reusableComponents || filters.elementorContainer || filters.elementorAtomic);
        return [
            '<div class="wira-core-filter-wrap">',
            '<button type="button" title="filter" class="filter wira-core-filter-button ' + (hasActiveFilter ? 'is-active' : '') + '" data-ti-core-filter-toggle="1" aria-expanded="' + (state.templateImporter.fullImportCoreFilterOpen ? 'true' : 'false') + '">',
            '<svg viewBox="0 0 512 512" height="1em" aria-hidden="true" focusable="false">',
            '<path d="M0 416c0 17.7 14.3 32 32 32l54.7 0c12.3 28.3 40.5 48 73.3 48s61-19.7 73.3-48L480 448c17.7 0 32-14.3 32-32s-14.3-32-32-32l-246.7 0c-12.3-28.3-40.5-48-73.3-48s-61 19.7-73.3 48L32 384c-17.7 0-32 14.3-32 32zm128 0a32 32 0 1 1 64 0 32 32 0 1 1 -64 0zM320 256a32 32 0 1 1 64 0 32 32 0 1 1 -64 0zm32-80c-32.8 0-61 19.7-73.3 48L32 224c-17.7 0-32 14.3-32 32s14.3 32 32 32l246.7 0c12.3 28.3 40.5 48 73.3 48s61-19.7 73.3-48l54.7 0c17.7 0 32-14.3 32-32s-14.3-32-32-32l-54.7 0c-12.3-28.3-40.5-48-73.3-48zM192 128a32 32 0 1 1 0-64 32 32 0 1 1 0 64zm73.3-64C253 35.7 224.8 16 192 16s-61 19.7-73.3 48L32 64C14.3 64 0 78.3 0 96s14.3 32 32 32l86.7 0c12.3 28.3 40.5 48 73.3 48s61-19.7 73.3-48L480 128c17.7 0 32-14.3 32-32s-14.3-32-32-32L265.3 64z"></path>',
            '</svg>',
            '</button>',
            state.templateImporter.fullImportCoreFilterOpen ? [
                '<div class="wira-core-filter-popover" data-ti-core-filter-popover="1">',
                '<h6>Core Features</h6>',
                '<label>',
                '<input type="checkbox" class="wirat-ui-checkbox" data-ti-core-feature-filter="landingPageTemplate" ' + (filters.landingPageTemplate ? 'checked' : '') + '>',
                '<span>Full Page Template</span>',
                '</label>',
                '<label>',
                '<input type="checkbox" class="wirat-ui-checkbox" data-ti-core-feature-filter="fullyCmsTemplate" ' + (filters.fullyCmsTemplate ? 'checked' : '') + '>',
                '<span>Fully CMS Template</span>',
                '</label>',
                '<label>',
                '<input type="checkbox" class="wirat-ui-checkbox" data-ti-core-feature-filter="reusableComponents" ' + (filters.reusableComponents ? 'checked' : '') + '>',
                '<span>Reusable Components</span>',
                '</label>',
                '<label>',
                '<input type="checkbox" class="wirat-ui-checkbox" data-ti-core-feature-filter="elementorContainer" ' + (filters.elementorContainer ? 'checked' : '') + '>',
                '<span>Elementor Container</span>',
                '</label>',
                '<label>',
                '<input type="checkbox" class="wirat-ui-checkbox" data-ti-core-feature-filter="elementorAtomic" ' + (filters.elementorAtomic ? 'checked' : '') + '>',
                '<span>Elementor Atomic</span>',
                '</label>',
                '</div>'
            ].join('') : '',
            '</div>'
        ].join('');
    }

    function getFullImportProgressPercent() {
        var progress = state.templateImporter.fullImportProgress || {};
        if (progress.phase === 'upload' || progress.phase === 'prepare') {
            return 0;
        }
        if (progress.phase === 'import') {
            var total = parseInt(progress.total || 0, 10);
            var current = parseInt(progress.current || 0, 10);
            if (total <= 0) {
                return 0;
            }
            return Math.max(0, Math.min(99, Math.round((current / total) * 100)));
        }
        if (progress.phase === 'done') {
            return 100;
        }
        return 0;
    }

    function renderTemplateImporterFullImportModal() {
        if (state.templateImporter.activeTab !== 'full-import') {
            return '';
        }
        if (!state.templateImporter.fullImportConfirmOpen && !state.templateImporter.uploading && !state.templateImporter.fullImportRunning) {
            return '';
        }

        var isDownloadingRemote = String(state.templateImporter.actionLoadingId || '').indexOf('import-full-remote-') === 0;
        var isBusy = state.templateImporter.uploading || state.templateImporter.fullImportRunning || isDownloadingRemote;
        var showImportProgress = !!state.templateImporter.fullImportRunning;
        var progress = state.templateImporter.fullImportProgress || {};
        var label = progress.label || (isBusy ? 'Processing import...' : 'Confirm full site for selected template.');
        var percent = getFullImportProgressPercent();
        var canClose = !isBusy;
        var isCompleted = !!state.templateImporter.fullImportCompleted;
        var awaitingPluginStep = !!state.templateImporter.fullImportAwaitingPluginStep;
        var requiredPlugins = Array.isArray(state.templateImporter.requiredPlugins) ? state.templateImporter.requiredPlugins : [];
        var autoInstallEnabled = !!state.templateImporter.autoInstallEnabled;
        var allPluginsReady = requiredPlugins.length
            ? requiredPlugins.every(function (plugin) { return !!plugin.installed && !!plugin.active; })
            : true;
        var wiraThemeReady = !shouldShowWiraThemeSwitchChecklistRow() || isTargetWiraThemeActive();
        var allRequirementsReady = allPluginsReady && wiraThemeReady;
        var completeSetupDisabled = !!(state.templateImporter.installingRequiredPlugins || allRequirementsReady);
         var pluginRows = requiredPlugins.map(function (plugin) {
             var key = getRequiredPluginSelectionKey(plugin);
             var checked = !!state.templateImporter.installModalSelections[key];
             var status = (plugin.installed && plugin.active)
                 ? 'Installed & Active'
                 : (plugin.installed ? 'Installed (Inactive)' : 'Not Installed');
             var lockChecked = !!(plugin.installed && plugin.active);
             var purchaseBadge = plugin && plugin.requires_purchase
                 ? (' <span class="wira-ti-plugin-purchase-warning">' + escapeHtml(String(plugin.purchase_label || 'Need additional purchase')) + '</span>')
                 : '';
             var actions = [];
             if (!autoInstallEnabled) {
                 if (!plugin.requires_purchase && !plugin.installed && plugin.install_url) {
                     actions.push('<a class="button wira-button-tertiary" href="' + escapeHtml(String(plugin.install_url)) + '" target="_blank" rel="noopener">Install</a>');
                 } else if (!plugin.requires_purchase && !plugin.installed && plugin.install_screen_url) {
                     actions.push('<a class="button wira-button-tertiary" href="' + escapeHtml(String(plugin.install_screen_url)) + '" target="_blank" rel="noopener">Install</a>');
                 }
                 if (!plugin.requires_purchase && plugin.installed && !plugin.active && plugin.activate_url) {
                     actions.push('<a class="button wira-button-tertiary" href="' + escapeHtml(String(plugin.activate_url)) + '" target="_blank" rel="noopener">Activate</a>');
                 } else if (!plugin.requires_purchase && plugin.installed && !plugin.active && plugin.activate_screen_url) {
                     actions.push('<a class="button wira-button-tertiary" href="' + escapeHtml(String(plugin.activate_screen_url)) + '" target="_blank" rel="noopener">Activate</a>');
                 }
             }
             if (plugin && plugin.requires_purchase && plugin.purchase_url) {
                 actions.push('<a class="button wira-button-tertiary" href="' + escapeHtml(String(plugin.purchase_url)) + '" target="_blank" rel="noopener">' + escapeHtml(String(plugin.purchase_button_label || 'Purchase')) + '</a>');
             }
             return [
                 '<label class="wira-ti-plugin-check-row">',
                 '<input type="checkbox" data-ti-install-plugin-toggle="' + escapeHtml(key) + '" ' + (checked ? 'checked' : '') + ' ' + ((isBusy || lockChecked) ? 'disabled' : '') + '>',
                 '<span class="wira-ti-plugin-check-text">',
                 '<strong>' + escapeHtml(plugin.name || plugin.slug || plugin.file || 'Plugin') + purchaseBadge + '</strong>',
                 '<small>' + escapeHtml(state.templateImporter.installingRequiredPlugins && checked ? 'Checking...' : status) + '</small>',
                 '</span>',
                 actions.length ? '<span class="wira-ti-plugin-check-actions">' + actions.join(' ') + '</span>' : '',
                 '</label>'
             ].join('');
        }).join('');
        var hasPendingKit = !!(parseInt(state.templateImporter.fullImportPendingKitId || 0, 10) || 0);
        var hasPendingRemoteSlug = !!String(state.templateImporter.fullImportPendingRemoteSlug || '');
        var features = Array.isArray(state.templateImporter.fullImportPendingFeatures) ? state.templateImporter.fullImportPendingFeatures : [];
        var whatImportItems = Array.isArray(state.templateImporter.fullImportPendingWhatImport) ? state.templateImporter.fullImportPendingWhatImport : [];
        var pendingRemoteKit = hasPendingRemoteSlug
            ? (state.templateImporter.fullRemoteKits || []).find(function (item) {
                return String(item && item.slug ? item.slug : '') === String(state.templateImporter.fullImportPendingRemoteSlug || '');
            })
            : null;
        var isSubscribeOnly = !!(pendingRemoteKit && String(pendingRemoteKit.pricing_type || '').toLowerCase() === 'subscribe');
        var shouldGuardSubscribe = hasPendingRemoteSlug && !pendingRemoteKit;
        var canInstallSubscribe = !isSubscribeOnly || state.extendedLicenseActive;
        var featureItems = features.filter(function (item) {
            return String(item || '').trim().length > 0;
        });
        var normalizedWhatImportItems = whatImportItems.filter(function (item) {
            return String(item || '').trim().length > 0;
        });
        var showFeatureList = !showImportProgress && !awaitingPluginStep && hasPendingRemoteSlug && featureItems.length;
        var showWhatImportList = !showImportProgress && !awaitingPluginStep && hasPendingKit && label === 'You can start template import now.' && normalizedWhatImportItems.length;
        var featureIcon = '<svg class="wira-ti-feature-icon" xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="currentColor" aria-hidden="true" focusable="false"><path d="m422-232 207-248H469l29-227-185 267h139l-30 208ZM320-80l40-280H160l360-520h80l-40 320h240L400-80h-80Zm151-390Z"/></svg>';
        var wwiIcon = '<svg class="wira-ti-feature-icon" xmlns="http://www.w3.org/2000/svg" height="18" viewBox="0 -960 960 960" width="18" fill="currentColor" aria-hidden="true" focusable="false"><path d="m424-408-86-86q-11-11-28-11t-28 11q-11 11-11 28t11 28l114 114q12 12 28 12t28-12l226-226q11-11 11-28t-11-28q-11-11-28-11t-28 11L424-408Zm56 328q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/></svg>';        
        var featureListMarkup = showFeatureList ? [
            '<div class="wira-ti-feature-list">',
            '<strong class="accent-text">Features:</strong>',
            '<ul class="wirakit-fi-features-list">',
            featureItems.map(function (item) {
                return '<li><span class="wira-ti-feature-icon-wrap" style="color: var(--wirat-color-primary);">' + featureIcon + '</span><span class="wira-ti-feature-text">' + escapeHtml(item) + '</span></li>';
            }).join(''),
            '</ul>',
            '</div>'
        ].join('') : '';
        var whatImportMarkup = showWhatImportList ? [
            '<div class="wira-ti-feature-list wira-ti-what-import-list">',
            '<strong class="accent-text">What Will Import:</strong>',
            '<ul class="wirakit-fi-features-list">',
            normalizedWhatImportItems.map(function (item) {
                return '<li><span class="wira-ti-feature-icon-wrap" style="color: var(--wirat-color-primary);">' + wwiIcon + '</span><span class="wira-ti-feature-text">' + escapeHtml(item) + '</span></li>';
            }).join(''),
            '</ul>',
            '</div>'
        ].join('') : '';

        return [
            '<div class="wira-modal-overlay" data-ti-full-import-modal-overlay="1">',
            '<div class="wira-modal" role="dialog" aria-modal="true" aria-label="Full Site Import">',
            '<div class="wira-modal-header">',
            '<h5>Full Site Import</h5>',
            canClose ? '<button type="button" class="wira-modal-close" data-ti-full-import-modal-close="1" aria-label="Close">&times;</button>' : '',
            '</div>',
            '<div class="wira-modal-body">',
            state.templateImporter.errorMessage ? '<p class="wira-error-text">' + escapeHtml(state.templateImporter.errorMessage) + '</p>' : '',
            (!isBusy && !hasPendingKit && hasPendingRemoteSlug) ? '<div class="wira-warning-box"><strong>Warning:</strong> Full Site Template will override existing pages, template assignments, and menu locations.</div>' : '',
            showImportProgress ? '<div class="wira-warning-box"><strong>Warning:</strong> Do not reload or close this page while template import is running.</div>' : '',
            '<p><strong>Template:</strong> ' + escapeHtml(state.templateImporter.fullImportPendingFileName || '-') + '</p>',
            featureListMarkup,
            whatImportMarkup,
            '<p>' + escapeHtml(label) + '</p>',
            awaitingPluginStep ? [
                '<div class="wira-ti-plugin-checklist">',
                renderActivatedWiraThemeChecklistRow(),
                pluginRows || '<p class="description">No required plugins found.</p>',
                '</div>',
                '<div class="wira-ti-elementor-options">',
                '<label class="wira-ti-plugin-check-row">',
                '<input type="checkbox" data-ti-disable-default-colors="1" checked disabled>',
                '<span class="wira-ti-plugin-check-text"><strong>Disable Default Colors (Elementor)</strong><small>Checked</small></span>',
                '</label>',
                '<label class="wira-ti-plugin-check-row">',
                '<input type="checkbox" data-ti-disable-default-fonts="1" checked disabled>',
                '<span class="wira-ti-plugin-check-text"><strong>Disable Default Fonts (Elementor)</strong><small>Checked</small></span>',
                '</label>',
                '</div>'
            ].join('') : '',
            showImportProgress ? [
                '<div class="wira-ti-full-import-progress">',
                '<div class="wira-ti-full-import-progress-bar" style="width: ' + String(percent) + '%;"></div>',
                '</div>',
                '<p class="description">', escapeHtml(String(percent) + '% completed'), '</p>'
            ].join('') : '',
            '</div>',
            '<div class="wira-modal-footer">',
            isCompleted
                ? '<button type="button" class="button wira-button-secondary" data-ti-full-import-close="1">Close</button>'
                : '',
            isCompleted
                ? '<a class="button wira-button-primary" href="' + escapeHtml((data.homeUrl || data.siteUrl || '/')) + '" target="_blank" rel="noopener noreferrer">Visit Site</a>'
                : '',
            canClose && !isCompleted && !awaitingPluginStep && !hasPendingKit && hasPendingRemoteSlug
                ? '<button type="button" class="button wira-button-secondary" data-ti-full-import-modal-cancel="1">Cancel</button>'
                : '',
            canClose && !awaitingPluginStep && hasPendingKit
                ? '<button type="button" class="button wira-button-secondary" data-ti-full-import-back-step="1">Back Step</button>'
                : '',
            canClose && awaitingPluginStep
                ? '<button type="button" class="button wira-button-warning" data-ti-full-import-install="1" ' + (completeSetupDisabled ? 'disabled' : '') + '>' + (state.templateImporter.installingRequiredPlugins ? 'Processing...' : (autoInstallEnabled ? 'Complete Setup' : 'Apply & Refresh')) + '</button>'
                : '',
            canClose && awaitingPluginStep
                ? '<button type="button" class="button wira-button-primary" data-ti-full-import-next-step="1" ' + ((!allRequirementsReady || state.templateImporter.installingRequiredPlugins) ? 'disabled' : '') + '>Next Step</button>'
                : '',
            canClose && !awaitingPluginStep && !isCompleted && (hasPendingKit || hasPendingRemoteSlug)
                ? (
                    ((!canInstallSubscribe && hasPendingRemoteSlug) || shouldGuardSubscribe)
                        ? '<a class="button wira-button-upgrade" href="' + escapeHtml(GET_ALL_ACCESS_URL) + '" target="_blank" rel="noopener noreferrer"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24"><path d="m18 0 8 12 10-8-4 20H4L0 4l10 8 8-12z"></path></svg>Get All Access</a>'
                        : '<button type="button" class="button wira-button-primary" data-ti-full-import-modal-start="1" ' + (isDownloadingRemote ? 'disabled' : '') + '>' + (isDownloadingRemote ? 'Downloading Package...' : (hasPendingKit ? 'Start Import Template' : 'Start Import')) + '</button>'
                )
                : (canClose ? '' : '<button type="button" class="button wira-button-primary" disabled>Importing...</button>'),
            '</div>',
            '</div>',
            '</div>'
        ].join('');
    }

    function renderTemplateImporterFullImportCancelModal() {
        if (!state.templateImporter.fullImportCancelConfirmOpen) {
            return '';
        }

        return [
            '<div class="wira-modal-overlay" data-ti-full-import-cancel-modal-overlay="1">',
            '<div class="wira-modal modal-warning" role="dialog" aria-modal="true" aria-label="Cancel Import Confirmation">',
            '<div class="wira-modal-header">',
            '<h5>Cancel Import</h5>',
            '<button type="button" class="wira-modal-close" data-ti-full-import-cancel-no="1" aria-label="Close">&times;</button>',
            '</div>',
            '<div class="wira-modal-body">',
            '<button type="button" class="button wira-button-secondary" data-ti-full-import-cancel-no="1">Keep Import</button>',
            '<button type="button" class="button wira-button-primary" data-ti-full-import-cancel-yes="1">Cancel Import</button>',
            '</div>',
            '</div>',
            '</div>'
        ].join('');
    }

    function renderTemplateImporterKitsGrid() {
        var kits = state.templateImporter.kits || [];

        if (state.templateImporter.loading) {
            return '<p>Loading imported kits...</p>';
        }

        if (!kits.length) {
            return '<p>No imported template kits yet. Browse and import template or Upload a kit from Import Template tab.</p>';
        }

        return [
            '<div class="wira-settings-group-grid template-kit">',
            kits.map(function (kit) {
                var busy = state.templateImporter.actionLoadingId === ('delete-kit-' + String(kit.id));
                return [
                    '<div class="wira-setting-item row-box">',
                    kit.screenshot ? '<div class="wira-ti-template-thumb"><img src="' + escapeHtml(kit.screenshot) + '" alt="' + escapeHtml(kit.title || 'Template Kit') + '"></div>' : '<div class="wira-ti-template-thumb wira-ti-kit-thumb-empty"></div>',
                    '<div class="wira-tk-wrapper">',
                    '<div class="template-kit-imported">',
                    '<h6>', escapeHtml(kit.title || 'Untitled Kit'), '</h6>',
                    '<p class="description">', escapeHtml((kit.template_count || 0) + ' templates'), '</p>',
                    '</div>',
                    '<div class="wira-template-builder-toolbar no-margin">',
                    '<button type="button" class="button wira-button-primary" data-ti-view-kit="', String(kit.id), '">View Templates</button>',
                    '<button type="button" class="button button-warning" data-ti-delete-kit="', String(kit.id), '" ', busy ? 'disabled' : '', '>',
                    busy ? 'Deleting...' : 'Delete',
                    '</button>',
                    '</div>',
                    '</div>',
                    '</div>'
                ].join('');
            }).join(''),
            '</div>'
        ].join('');
    }

    function renderTemplateImporterTemplatesGrid() {
        var templates = state.templateImporter.templates || [];
        var kit = getTemplateImporterKitById(state.templateImporter.selectedKitId);
        var requiredPlugins = Array.isArray(state.templateImporter.requiredPlugins) ? state.templateImporter.requiredPlugins : [];
        var hasMissingRequiredPlugins = requiredPlugins.some(function (plugin) {
            return !plugin.installed || !plugin.active;
        });

        if (state.templateImporter.templatesLoading) {
            return '<p>Loading templates...</p>';
        }

        if (state.templateImporter.templatesError) {
            return '<p class="wira-error-text">' + escapeHtml(state.templateImporter.templatesError) + '</p>';
        }

        if (!templates.length) {
            return '<p>No templates found in this kit.</p>';
        }

        return [
            '<div class="wira-template-builder-toolbar no-border">',
            '<strong class="template-kit-imported-name">', escapeHtml((kit && kit.title ? kit.title : 'Template Kit') + ' Templates'), '</strong class="template-kit-imported-name">',
            '<button type="button" class="button wira-button-primary" data-ti-import-all="', String(state.templateImporter.selectedKitId), '" ', state.templateImporter.importingAll ? 'disabled' : '', '>',
            state.templateImporter.importingAll ? 'Importing...' : '<span class="dashicons dashicons-clipboard"></span> Import All',
            '</button>',
            '</div>',
            hasMissingRequiredPlugins ? [
                '<div class="wira-template-builder-toolbar required-warning">',
                '<span class="description">Required plugins are not fully installed or activated.</span>',
                '<button type="button" class="button wira-button-warning" data-ti-install-required-plugins="', String(state.templateImporter.selectedKitId), '" ', state.templateImporter.installingRequiredPlugins ? 'disabled' : '', '>',
                state.templateImporter.installingRequiredPlugins ? 'Checking...' : '<span class="dashicons dashicons-info"></span> Required Plugins',
                '</button>',
                '</div>'
            ].join('') : '',
            '<div class="wira-settings-group-grid template-kit">',
            templates.map(function (template) {
                var key = 'import-template-' + String(template.id);
                var busy = state.templateImporter.actionLoadingId === key;
                var hasImported = Array.isArray(template.imports) && template.imports.length > 0;
                var latestImport = hasImported ? template.imports[template.imports.length - 1] : null;
                var latestImportedId = latestImport && latestImport.imported_template_id ? parseInt(latestImport.imported_template_id, 10) : 0;

                return [
                    '<div class="wira-setting-item row-box">',
                    hasImported ? '<p class="imported-total">Imported ' + String(template.imports.length) + 'x</p>' : '',
                    template.screenshot ? '<div class="wira-ti-template-thumb"><img src="' + escapeHtml(template.screenshot) + '" alt="' + escapeHtml(template.name || 'Template') + '"></div>' : '<div class="wira-ti-template-thumb wira-ti-template-thumb-empty"></div>',
                    '<div class="wira-w100">',
                    '<div class="wira-tk-wrapper">',
                    '<div class="template-kit-imported">',
                    '<h6>', escapeHtml(template.name || 'Untitled Template'), '</h6>',
                    template.unmet_requirements && template.unmet_requirements.length ? '<p class="wira-error-text">' + escapeHtml(template.unmet_requirements.join(', ')) + '</p>' : '',
                    '</div>',
                    '<div class="wira-template-builder-toolbar no-margin">',
                    hasImported
                        ? '<button type="button" class="button wira-button-secondary" data-ti-import-template-again="' + String(template.id) + '" ' + (busy ? 'disabled' : '') + '>' + (busy ? 'Importing...' : '<span class="dashicons dashicons-plus-alt"></span> Import Again') + '</button>'
                        : '<button type="button" class="button wira-button-primary" data-ti-import-template="' + String(template.id) + '" ' + (busy ? 'disabled' : '') + '>' + (busy ? 'Importing...' : '<span class="dashicons dashicons-plus-alt"></span> Import Template') + '</button>',
                    hasImported && latestImportedId ? '<a class="button wira-button-tertiary" href="' + escapeHtml(getTemplateEditElementorUrl(latestImportedId)) + '" target="_blank" rel="noopener noreferrer">Edit With Elementor</a>' : '',
                    '</div>',
                    '</div>',
                    '</div>',
                    '</div>'
                ].join('');
            }).join(''),
            '</div>'
        ].join('');
    }

    function getRequiredPluginSelectionKey(plugin) {
        if (!plugin || typeof plugin !== 'object') {
            return '';
        }
        if (plugin.slug) {
            return String(plugin.slug);
        }
        if (plugin.file) {
            return String(plugin.file);
        }
        if (plugin.name) {
            return String(plugin.name);
        }
        return '';
    }

    function openInstallRequiredPluginsModal() {
        var requiredPlugins = Array.isArray(state.templateImporter.requiredPlugins) ? state.templateImporter.requiredPlugins : [];
        if (!requiredPlugins.length) {
            state.templateImporter.templatesError = 'No required plugins found.';
            render();
            return;
        }

        var selections = {};
        requiredPlugins.forEach(function (plugin) {
            var key = getRequiredPluginSelectionKey(plugin);
            if (!key) {
                return;
            }
            selections[key] = (!plugin.installed || !plugin.active);
        });

        state.templateImporter.installModalOpen = true;
        state.templateImporter.installModalError = '';
        state.templateImporter.installModalSelections = selections;
        state.templateImporter.disableElementorDefaultColors = true;
        state.templateImporter.disableElementorDefaultFonts = true;
        render();
    }

    function closeInstallRequiredPluginsModal() {
        if (state.templateImporter.installingRequiredPlugins) {
            return;
        }
        var pendingFullImport = !!state.templateImporter.fullImportAwaitingPluginStep;
        var pendingKitId = parseInt(state.templateImporter.fullImportPendingKitId || 0, 10) || 0;
        state.templateImporter.installModalOpen = false;
        state.templateImporter.installModalError = '';
        state.templateImporter.installModalSelections = {};
        state.templateImporter.disableElementorDefaultColors = true;
        state.templateImporter.disableElementorDefaultFonts = true;
        if (pendingFullImport) {
            state.templateImporter.fullImportAwaitingPluginStep = false;
            state.templateImporter.fullImportPendingKitId = 0;
        }
        render();

        if (pendingFullImport && pendingKitId) {
            runFullImportFlow(pendingKitId);
        }
    }

    function renderInstallRequiredPluginsModal() {
        if (!state.templateImporter.installModalOpen) {
            return '';
        }

        var requiredPlugins = Array.isArray(state.templateImporter.requiredPlugins) ? state.templateImporter.requiredPlugins : [];
        var autoInstallEnabled = !!state.templateImporter.autoInstallEnabled;
         var pluginRows = requiredPlugins.map(function (plugin) {
             var key = getRequiredPluginSelectionKey(plugin);
             var checked = !!state.templateImporter.installModalSelections[key];
             var status = (plugin.installed && plugin.active)
                 ? 'Installed & Active'
                 : (plugin.installed ? 'Installed (Inactive)' : 'Not Installed');
             var lockChecked = !!(plugin.installed && plugin.active);
             var purchaseBadge = plugin && plugin.requires_purchase
                 ? (' <span class="wira-ti-plugin-purchase-warning">' + escapeHtml(String(plugin.purchase_label || 'Need additional purchase')) + '</span>')
                 : '';
             var actions = [];
             if (!autoInstallEnabled) {
                 if (!plugin.requires_purchase && !plugin.installed && plugin.install_url) {
                     // Open in a new tab to keep the Template Kit UI in place.
                     actions.push('<a class="button wira-button-tertiary" href="' + escapeHtml(String(plugin.install_url)) + '" target="_blank" rel="noopener">Install</a>');
                 } else if (!plugin.requires_purchase && !plugin.installed && plugin.install_screen_url) {
                     actions.push('<a class="button wira-button-tertiary" href="' + escapeHtml(String(plugin.install_screen_url)) + '" target="_blank" rel="noopener">Install</a>');
                 }
                 if (!plugin.requires_purchase && plugin.installed && !plugin.active && plugin.activate_url) {
                     // Open in a new tab to keep the Template Kit UI in place.
                     actions.push('<a class="button wira-button-tertiary" href="' + escapeHtml(String(plugin.activate_url)) + '" target="_blank" rel="noopener">Activate</a>');
                 } else if (!plugin.requires_purchase && plugin.installed && !plugin.active && plugin.activate_screen_url) {
                     actions.push('<a class="button wira-button-tertiary" href="' + escapeHtml(String(plugin.activate_screen_url)) + '" target="_blank" rel="noopener">Activate</a>');
                 }
             }
             if (plugin && plugin.requires_purchase && plugin.purchase_url) {
                 actions.push('<a class="button wira-button-upgrade" href="' + escapeHtml(String(plugin.purchase_url)) + '" target="_blank" rel="noopener">' + escapeHtml(String(plugin.purchase_button_label || 'Purchase')) + '</a>');
             }
             return [
                 '<label class="wira-ti-plugin-check-row">',
                 '<input type="checkbox" data-ti-install-plugin-toggle="' + escapeHtml(key) + '" ' + (checked ? 'checked' : '') + ' ' + ((state.templateImporter.installingRequiredPlugins || lockChecked) ? 'disabled' : '') + '>',
                 '<span class="wira-ti-plugin-check-text">',
                 '<strong>' + escapeHtml(plugin.name || plugin.slug || plugin.file || 'Plugin') + purchaseBadge + '</strong>',
                 '<small>' + escapeHtml(status) + '</small>',
                 '</span>',
                 actions.length ? '<span class="wira-ti-plugin-check-actions">' + actions.join(' ') + '</span>' : '',
                 '</label>'
             ].join('');
         }).join('');
        var colorsDisabled = !!(state.templateImporter.elementorSettings && state.templateImporter.elementorSettings.disable_default_colors);
        var fontsDisabled = !!(state.templateImporter.elementorSettings && state.templateImporter.elementorSettings.disable_default_fonts);
        var helpText = autoInstallEnabled
            ? 'Select the plugins you want, then click Complete Setup. This will try to install and activate plugins automatically.'
            : 'Install/Activate opens WordPress core in a new tab. After you finish there, return here and click Apply & Refresh. This plugin does not install or activate other plugins automatically.';

        return [
            '<div class="wira-modal-overlay" data-ti-install-modal-overlay="1">',
            '<div class="wira-modal" role="dialog" aria-modal="true" aria-label="Required Plugins">',
            '<div class="wira-modal-header">',
            '<h5>Required Plugins</h5>',
            '<button type="button" class="wira-modal-close" data-ti-install-modal-close-control="1" aria-label="Close">&times;</button>',
            '</div>',
            '<div class="wira-modal-body">',
            state.templateImporter.installModalError ? '<p class="wira-error-text">' + escapeHtml(state.templateImporter.installModalError) + '</p>' : '',
            '<p class="description">' + escapeHtml(helpText) + '</p>',
            '<div class="wira-ti-plugin-checklist">',
            renderActivatedWiraThemeChecklistRow(),
            pluginRows,
            '</div>',
            '<div class="wira-ti-elementor-options">',
            '<label class="wira-ti-plugin-check-row">',
            '<input type="checkbox" data-ti-disable-default-colors="1" checked disabled>',
            '<span class="wira-ti-plugin-check-text"><strong>Disable Default Colors (Elementor)</strong><small>' + (colorsDisabled ? 'Already disabled in Elementor settings.' : 'Checked') + '</small></span>',
            '</label>',
            '<label class="wira-ti-plugin-check-row">',
            '<input type="checkbox" data-ti-disable-default-fonts="1" checked disabled>',
            '<span class="wira-ti-plugin-check-text"><strong>Disable Default Fonts (Elementor)</strong><small>' + (fontsDisabled ? 'Already disabled in Elementor settings.' : 'Checked') + '</small></span>',
            '</label>',
            '</div>',
            '</div>',
            '<div class="wira-modal-footer">',
            '<button type="button" class="button wira-button-secondary" data-ti-install-modal-close-control="1" ' + (state.templateImporter.installingRequiredPlugins ? 'disabled' : '') + '>Cancel</button>',
            '<button type="button" class="button wira-button-primary" data-ti-install-modal-submit="1" ' + (state.templateImporter.installingRequiredPlugins ? 'disabled' : '') + '>',
            state.templateImporter.installingRequiredPlugins ? 'Processing...' : (autoInstallEnabled ? 'Complete Setup' : 'Apply & Refresh'),
            '</button>',
            '</div>',
            '</div>',
            '</div>'
        ].join('');
    }

    function renderTemplateImporterImportedTab() {
        var selectedKitId = state.templateImporter.selectedKitId;
        return [
            '<div class="wira-template-builder-toolbar imported-tkit">',
            '<h4>Imported Template Kits <span class="dashicons dashicons-editor-help wira-inline-tooltip" title="Imported Template Kits only lists Template Kit imports. Full Site Templates appear in the My Templates Elementor" aria-label="Imported Template Kits info"></span></h4>',
            selectedKitId ? '<button type="button" class="button wira-button-secondary" data-ti-back-list="1">Back to Kits</button>' : '<button type="button" class="button wira-button-secondary" data-ti-refresh-kits="1">Refresh</button>',
            '</div>',
            state.templateImporter.errorMessage ? '<p class="wira-error-text">' + escapeHtml(state.templateImporter.errorMessage) + '</p>' : '',
            selectedKitId ? renderTemplateImporterTemplatesGrid() : renderTemplateImporterKitsGrid()
        ].join('');
    }

    function renderTemplateImporterBrowseGrid() {
        var kits = state.templateImporter.remoteKits || [];
        var query = (state.templateImporter.browseSearch || '').toLowerCase().trim();
        var pricingFilter = String(state.templateImporter.browsePricingFilter || 'all').toLowerCase();

        if (query) {
            kits = kits.filter(function (kit) {
                var haystack = [
                    kit && kit.name ? String(kit.name) : '',
                    kit && kit.slug ? String(kit.slug) : '',
                    kit && kit.version ? String(kit.version) : ''
                ].join(' ').toLowerCase();
                return haystack.indexOf(query) !== -1;
            });
        }

        if (pricingFilter === 'free' || pricingFilter === 'subscribe') {
            kits = kits.filter(function (kit) {
                return String(kit && kit.pricing_type ? kit.pricing_type : 'free').toLowerCase() === pricingFilter;
            });
        }

        kits = sortKitsFreeFirst(kits);

        if (state.templateImporter.remoteLoading) {
            return '<p>Loading templates...</p>';
        }

        if (state.templateImporter.remoteError) {
            return '<p class="wira-error-text">' + escapeHtml(state.templateImporter.remoteError) + '</p>';
        }

        if (!kits.length) {
            return '<p>No templates found.</p>';
        }

        var pageData = paginateItems(kits, state.templateImporter.browsePage, 6);
        state.templateImporter.browsePage = pageData.currentPage;
        kits = pageData.items;

        return [
            '<div class="wira-settings-group-grid template-kit">',
            kits.map(function (kit) {
                var importBusy = state.templateImporter.actionLoadingId === ('import-remote-' + String(kit.slug || ''));
                var isSubscribeOnly = String(kit && kit.pricing_type ? kit.pricing_type : '').toLowerCase() === 'subscribe';
                var canInstallSubscribe = !isSubscribeOnly || state.extendedLicenseActive;
                return [
                    '<div class="wira-setting-item row-box">',
                    isSubscribeOnly ? '<span class="wira-premium-ribbon"><span>Premium</span></span>' : '',
                    kit.thumbnail ? '<div class="wira-ti-template-thumb"><img src="' + escapeHtml(kit.thumbnail) + '" alt="' + escapeHtml(kit.name || kit.slug || 'Demo Kit') + '"></div>' : '<div class="wira-ti-template-thumb wira-ti-template-thumb-empty"></div>',
                    '<div class="wira-tk-wrapper">',
                    '<div class="template-kit-imported">',
                    '<div class="wira-template-version-row">',
                    '<p class="description">', escapeHtml(kit.version ? 'v' + kit.version : ''), '</p>',
                    renderTemplateBadges(kit),
                    '</div>',
                    '<h6>', escapeHtml(kit.name || kit.slug || 'Untitled Kit'), '</h6>',
                    '</div>',
                    '<div class="wira-template-builder-toolbar no-margin">',
                    kit.demo ? '<a class="button wira-button-secondary" href="' + escapeHtml(kit.demo) + '" target="_blank" rel="noopener noreferrer"><span class="dashicons dashicons-desktop"></span> Demo</a>' : '',
                    canInstallSubscribe
                        ? '<button type="button" class="button wira-button-primary" data-ti-import-remote="' + escapeHtml(kit.slug || '') + '" ' + (importBusy ? 'disabled' : '') + '>' + (importBusy ? 'Importing...' : renderInstallTemplateIcon() + 'Import Template Kit') + '</button>'
                        : (
                            '<a class="button wira-button-upgrade" href="https://wiratheme.com/wirakit/wira-extended/" target="_blank" rel="noopener noreferrer"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24"><path d="m18 0 8 12 10-8-4 20H4L0 4l10 8 8-12z"></path></svg>Premium Template</a>'
                        ),
                    '</div>',
                    '</div>',
                    '</div>'
                ].join('');
            }).join(''),
            '</div>',
            renderTemplatePagination('browse', pageData)
        ].join('');
    }

    function renderTemplateImporterFullImportBrowseGrid() {
        var kits = state.templateImporter.fullRemoteKits || [];
        var query = (state.templateImporter.fullImportBrowseSearch || '').toLowerCase().trim();
        var pricingFilter = String(state.templateImporter.fullImportPricingFilter || 'all').toLowerCase();

        kits = kits.filter(function (kit) {
            return String(kit && kit.import_type ? kit.import_type : 'template_kit') === 'full_import';
        });

        if (query) {
            kits = kits.filter(function (kit) {
                var haystack = [
                    kit && kit.name ? String(kit.name) : '',
                    kit && kit.slug ? String(kit.slug) : '',
                    kit && kit.version ? String(kit.version) : ''
                ].join(' ').toLowerCase();
                return haystack.indexOf(query) !== -1;
            });
        }

        if (pricingFilter === 'free' || pricingFilter === 'subscribe') {
            kits = kits.filter(function (kit) {
                return String(kit && kit.pricing_type ? kit.pricing_type : 'free').toLowerCase() === pricingFilter;
            });
        }

        var coreFilters = state.templateImporter.fullImportCoreFilters || {};
        if (coreFilters.landingPageTemplate) {
            kits = kits.filter(function (kit) {
                return isTruthyFeature(kit && !kit.wira_cpt_api_landing_badge);
            });
        }
        if (coreFilters.fullyCmsTemplate) {
            kits = kits.filter(function (kit) {
                return isTruthyFeature(kit && kit.fully_cms_template);
            });
        }
        if (coreFilters.reusableComponents) {
            kits = kits.filter(function (kit) {
                return isTruthyFeature(kit && kit.reusable_components);
            });
        }
        if (coreFilters.elementorContainer) {
            kits = kits.filter(function (kit) {
                return isTruthyFeature(kit && kit.wira_cpt_api_elementor_container);
            });
        }
        if (coreFilters.elementorAtomic) {
            kits = kits.filter(function (kit) {
                return isTruthyFeature(kit && kit.wira_cpt_api_elementor_atomic);
            });
        }

        kits = sortKitsFreeFirst(kits);

        if (state.templateImporter.fullRemoteLoading) {
            return '<p>Loading templates...</p>';
        }

        if (state.templateImporter.fullRemoteError) {
            return '<p class="wira-error-text">' + escapeHtml(state.templateImporter.fullRemoteError) + '</p>';
        }

        if (!kits.length) {
            return '<p>No full site templates found.</p>';
        }

        var pageData = paginateItems(kits, state.templateImporter.fullImportPage, 6);
        state.templateImporter.fullImportPage = pageData.currentPage;
        kits = pageData.items;

        return [
            '<div class="wira-settings-group-grid template-kit">',
            kits.map(function (kit) {
                var importBusy = state.templateImporter.actionLoadingId === ('import-full-remote-' + String(kit.slug || ''));
                var isSubscribeOnly = String(kit && kit.pricing_type ? kit.pricing_type : '').toLowerCase() === 'subscribe';
                var canInstallSubscribe = !isSubscribeOnly || state.extendedLicenseActive;
                return [
                    '<div class="wira-setting-item row-box">',
                    isSubscribeOnly ? '<span class="wira-premium-ribbon"><span>Premium</span></span>' : '',
                    kit.thumbnail ? '<div class="wira-ti-kit-thumb"><img src="' + escapeHtml(kit.thumbnail) + '" alt="' + escapeHtml(kit.name || kit.slug || 'Full Site Template') + '"></div>' : '<div class="wira-ti-kit-thumb wira-ti-kit-thumb-empty"></div>',
                    '<div class="wira-tk-wrapper">',
                    '<div class="template-kit-imported">',
                    '<div class="wira-template-version-row">',
                    '<p class="description">', escapeHtml(kit.version ? 'v' + kit.version : ''), '</p>',
                    renderTemplateBadges(kit),
                    '</div>',
                    '<h6>', escapeHtml(kit.name || kit.slug || 'Untitled Template'), '</h6>',
                    '</div>',
                    '<div class="wira-template-builder-toolbar no-margin">',
                    kit.demo ? '<a class="button wira-button-secondary" href="' + escapeHtml(kit.demo) + '" target="_blank" rel="noopener noreferrer"><span class="dashicons dashicons-desktop"></span> Demo</a>' : '',
                    canInstallSubscribe
                        ? '<button type="button" class="button wira-button-primary" data-ti-full-import-remote="' + escapeHtml(kit.slug || '') + '" data-ti-full-import-name="' + escapeHtml(kit.name || kit.slug || '') + '" ' + (importBusy ? 'disabled' : '') + '>' + (importBusy ? 'Preparing...' : renderInstallTemplateIcon() + 'Install Template') + '</button>'
                        : (
                            '<a class="button wira-button-upgrade" data-ti-full-import-remote="' + escapeHtml(kit.slug || '') + '" data-ti-full-import-name="' + escapeHtml(kit.name || kit.slug || '') + '" href="' + escapeHtml(GET_ALL_ACCESS_URL) + '" target="_blank" rel="noopener noreferrer"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24"><path d="m18 0 8 12 10-8-4 20H4L0 4l10 8 8-12z"></path></svg> Premium Template</a>'
                        ),
                    '</div>',
                    '</div>',
                    '</div>'
                ].join('');
            }).join(''),
            '</div>',
            renderTemplatePagination('full-import', pageData)
        ].join('');
    }

    function renderTemplateImporterBrowseDemoTab() {
        return [
            '<div class="wira-template-builder-toolbar imported-tkit">',
            '<h4>Elementor Template Kits <span class="dashicons dashicons-editor-help wira-inline-tooltip" title="Template Kits import individual templates. After import, you need to assign templates manually." aria-label="Template Kits info"></span></h4>',
            '<button type="button" class="button wira-button-secondary" data-ti-browse-refresh="1">Refresh</button>',
            '</div>',
            '<div class="wira-search-filter-row">',
            '<div class="wira-search-group">',
            '<svg class="wira-search-icon" aria-hidden="true" viewBox="0 0 24 24"><g><path d="M21.53 20.47l-3.66-3.66C19.195 15.24 20 13.214 20 11c0-4.97-4.03-9-9-9s-9 4.03-9 9 4.03 9 9 9c2.215 0 4.24-.804 5.808-2.13l3.66 3.66c.147.146.34.22.53.22s.385-.073.53-.22c.295-.293.295-.767.002-1.06zM3.5 11c0-4.135 3.365-7.5 7.5-7.5s7.5 3.365 7.5 7.5-3.365 7.5-7.5 7.5-7.5-3.365-7.5-7.5z"></path></g></svg>',
            '<input type="search" class="wira-search-input" value="' + escapeHtml(state.templateImporter.browseSearch || '') + '" placeholder="Search template..." data-ti-search-browse="1">',
            '</div>',
            '<div class="wira-filter-group">',
            '<div class="wira-radio-inputs" role="radiogroup" aria-label="Pricing filter">',
            '<label class="wira-radio">',
            '<input type="radio" name="wira-pricing-browse" value="all" data-ti-filter-browse="1" ' + ((state.templateImporter.browsePricingFilter || 'all') === 'all' ? 'checked' : '') + '>',
            '<span class="name">All</span>',
            '</label>',
            '<label class="wira-radio">',
            '<input type="radio" name="wira-pricing-browse" value="free" data-ti-filter-browse="1" ' + ((state.templateImporter.browsePricingFilter || 'all') === 'free' ? 'checked' : '') + '>',
            '<span class="name">Free</span>',
            '</label>',
            '<label class="wira-radio">',
            '<input type="radio" name="wira-pricing-browse" value="subscribe" data-ti-filter-browse="1" ' + ((state.templateImporter.browsePricingFilter || 'all') === 'subscribe' ? 'checked' : '') + '>',
            '<span class="name">Paid</span>',
            '</label>',
            '</div>',
            '</div>',
            '</div>',
            renderTemplateImporterBrowseGrid()
        ].join('');
    }

    function renderTemplateImporterView() {
        var importerBody = renderTemplateImporterImportedTab();
        if (state.templateImporter.activeTab === 'import-template') {
            importerBody = renderTemplateImporterUploadTab();
        } else if (state.templateImporter.activeTab === 'browse-demo') {
            importerBody = renderTemplateImporterBrowseDemoTab();
        } else if (state.templateImporter.activeTab === 'full-import') {
            importerBody = renderTemplateImporterFullImportTab();
        }

        return [
            '<div class="wira-admin-panel">',
            '<div class="panel-row">',
            '<div class="panel-column-5">',
            '<div class="bg-featured">',
            '<div class="panel-wrapper featured panel-featured-wrapper">',
            renderTemplateImporterTabButtons(),
            '</div>',
            '</div>',
            renderCustomService(),
            '</div>',
            '<div class="panel-column">',
            '<div class="panel-wrapper">',
            importerBody,
            '</div>',
            '</div>',
            '</div>',
            renderInstallRequiredPluginsModal(),
            renderTemplateImporterFullImportModal(),
            renderTemplateImporterFullImportCancelModal(),
            '</div>'
        ].join('');
    }

    function render() {
        var navDashboard = state.path === 'dashboard' ? 'active' : '';
        var navTemplateImporter = state.path === 'starter-template' ? 'active' : '';
        var logoUrl = data.logoUrl ? escapeHtml(data.logoUrl) : '';
        var logoWidth = data.logoWidth ? String(parseInt(data.logoWidth, 10) || 170) : '170';
        var content = state.path === 'dashboard' ? renderDashboardView() : renderTemplateImporterView();
        var dashboardHref = data.dashboardUrl || '';
        var headerActionButton = state.extendedLicenseActive
            ? '<a type="button" class="button wira-button-upgrade" href="' + escapeHtml(SUPPORT_URL) + '" target="_blank" rel="noopener noreferrer"><span class="dashicons dashicons-format-chat"></span> Contact Us</a>'
            : '<a type="button" class="button wira-button-upgrade" href="' + escapeHtml(GET_ALL_ACCESS_URL) + '" target="_blank" rel="noopener noreferrer"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 24"><path d="m18 0 8 12 10-8-4 20H4L0 4l10 8 8-12z"></path></svg>Get all Access</a>';

        root.innerHTML = [
            '<div class="wira-admin-dashboard-wrapper wira-admin">',
            '<div class="wira-admin-header">',
            '<div class="wira-admin-header-wrapper">',
            '<div class="wira-admin-header-left">',
            '<div class="logo-wrapper">',
            logoUrl ? '<img src="' + logoUrl + '" alt="Wira Kit" width="' + logoWidth + '" height="auto" decoding="async" class="custom-logo">' : '<h1>Wira Kit</h1>',
            '</div>',
            '<label class="wira-admin-burger" for="wira-admin-burger">',
            '<input type="checkbox" id="wira-admin-burger">',
            '<span></span>',
            '<span></span>',
            '<span></span>',
            '</label>',
            '<div class="wira-admin-menu">',
            '<ul>',
            dashboardHref ? '<li class="' + navDashboard + '"><a href="' + escapeHtml(dashboardHref) + '" class="accent-text" data-route="dashboard">Dashboard</a></li>' : '',
            '<li class="' + navTemplateImporter + '"><a href="' + escapeHtml(data.templateKitUrl || data.templateImporterUrl || '#') + '" class="accent-text" data-route="starter-template">Starter Templates</a></li>',
            '<li><a href="https://doc.wiratheme.com/" target="_blank" rel="noopener noreferrer" class="accent-text">Documentation <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="wira-link-arrow"><path d="M7 17L17 7"></path><path d="M7 7h10v10"></path></svg></a></li>',
            '</ul>',
            '</div>',
            '</div>',
            headerActionButton,
            '</div>',
            '</div>',
            content,
            '</div>'
        ].join('');

        syncSidebarActive(state.path);
    }

    function renderWithBrowseSearchFocus() {
        var currentValue = state.templateImporter.browseSearch || '';
        render();

        window.requestAnimationFrame(function () {
            var input = root.querySelector('[data-ti-search-browse]');
            if (!input) {
                return;
            }
            input.focus();
            try {
                input.setSelectionRange(currentValue.length, currentValue.length);
            } catch (error) {
                // noop
            }
        });
    }

    function renderWithFullImportSearchFocus() {
        var currentValue = state.templateImporter.fullImportBrowseSearch || '';
        render();

        window.requestAnimationFrame(function () {
            var input = root.querySelector('[data-ti-search-full-import]');
            if (!input) {
                return;
            }
            input.focus();
            try {
                input.setSelectionRange(currentValue.length, currentValue.length);
            } catch (error) {
                // noop
            }
        });
    }

    function setPath(path, push) {
        state.path = normalizePath(path);
        setAdminPath(state.path, push);

        if (state.path === 'starter-template') {
            ensureFullImportRemoteLoaded();
        }

        render();
    }

    function postAjax(action, payload, nonce) {
        var formData = new window.FormData();
        formData.append('action', action);
        formData.append('nonce', nonce || '');

        Object.keys(payload || {}).forEach(function (key) {
            formData.append(key, payload[key]);
        });

        return window.fetch(data.ajaxUrl || window.ajaxurl, {
            method: 'POST',
            credentials: 'same-origin',
            body: formData
        }).then(function (response) {
            return response.text().then(function (text) {
                try {
                    return JSON.parse(text);
                } catch (error) {
                    throw new Error(text ? text.substring(0, 200) : 'Invalid server response.');
                }
            });
        });
    }

    function ensureTemplateImporterLoaded(force) {
        if (state.templateImporter.loading) {
            return;
        }
        if (state.templateImporter.loaded && !force) {
            return;
        }

        state.templateImporter.loading = true;
        state.templateImporter.errorMessage = '';
        render();

        postAjax('Wirakit_ti_list_kits', {}, data.templateKitNonce || data.templateImporterNonce)
            .then(function (result) {
                if (!result || !result.success) {
                    var message = result && result.data && result.data.message ? result.data.message : 'Failed to load imported kits.';
                    throw new Error(message);
                }

                state.templateImporter.kits = Array.isArray(result.data && result.data.kits) ? result.data.kits : [];
                state.templateImporter.loaded = true;
                state.templateImporter.loading = false;

                if (state.templateImporter.selectedKitId) {
                    var found = getTemplateImporterKitById(state.templateImporter.selectedKitId);
                    if (!found) {
                        state.templateImporter.selectedKitId = 0;
                        state.templateImporter.templates = [];
                    }
                }

                render();
            })
            .catch(function (error) {
                state.templateImporter.loading = false;
                state.templateImporter.errorMessage = error && error.message ? error.message : 'Failed to load imported kits.';
                render();
            });
    }

    function ensureRemoteBrowseLoaded(force) {
        if (state.templateImporter.remoteLoading) {
            return;
        }
        if (state.templateImporter.remoteLoaded && !force) {
            return;
        }

        state.templateImporter.remoteLoading = true;
        state.templateImporter.remoteError = '';
        render();

        postAjax('Wirakit_ti_browse_kits', {}, data.templateKitNonce || data.templateImporterNonce)
            .then(function (result) {
                if (!result || !result.success) {
                    var message = result && result.data && result.data.message ? result.data.message : 'Failed to load template kits.';
                    throw new Error(message);
                }

                state.templateImporter.remoteKits = Array.isArray(result.data && result.data.kits) ? result.data.kits : [];
                state.templateImporter.remoteLoaded = true;
                state.templateImporter.remoteLoading = false;
                render();
            })
            .catch(function (error) {
                state.templateImporter.remoteLoading = false;
                state.templateImporter.remoteError = error && error.message ? error.message : 'Failed to load template kits.';
                render();
            });
    }

    function ensureFullImportRemoteLoaded(force) {
        if (state.templateImporter.fullRemoteLoading) {
            return;
        }
        if (state.templateImporter.fullRemoteLoaded && !force) {
            return;
        }

        state.templateImporter.fullRemoteLoading = true;
        state.templateImporter.fullRemoteError = '';
        render();

        postAjax('Wirakit_ti_browse_full_import_kits', {}, data.templateKitNonce || data.templateImporterNonce)
            .then(function (result) {
                if (!result || !result.success) {
                    var message = result && result.data && result.data.message ? result.data.message : 'Failed to load full site templates.';
                    throw new Error(message);
                }

                state.templateImporter.fullRemoteKits = Array.isArray(result.data && result.data.kits) ? result.data.kits : [];
                state.templateImporter.fullRemoteLoaded = true;
                state.templateImporter.fullRemoteLoading = false;
                render();
            })
            .catch(function (error) {
                state.templateImporter.fullRemoteLoading = false;
                state.templateImporter.fullRemoteError = error && error.message ? error.message : 'Failed to load full site templates.';
                render();
            });
    }

    function importRemoteKitBySlug(slug) {
        if (!slug) {
            return;
        }

        state.templateImporter.actionLoadingId = 'import-remote-' + String(slug);
        state.templateImporter.remoteError = '';
        render();

        postAjax(
            'Wirakit_ti_import_remote_kit',
            { slug: slug },
            data.templateKitNonce || data.templateImporterNonce
        )
            .then(function (result) {
                if (!result || !result.success) {
                    var message = result && result.data && result.data.message ? result.data.message : 'Failed to import remote kit.';
                    throw new Error(message);
                }

                state.templateImporter.actionLoadingId = '';
                state.templateImporter.activeTab = 'imported-template';
                ensureTemplateImporterLoaded(true);
            })
            .catch(function (error) {
                state.templateImporter.actionLoadingId = '';
                state.templateImporter.remoteError = error && error.message ? error.message : 'Failed to import remote kit.';
                render();
            });
    }

    function importFullImportRemoteKitBySlug(slug, displayName) {
        if (!slug) {
            return;
        }

        var pendingKit = (state.templateImporter.fullRemoteKits || []).find(function (item) {
            return String(item && item.slug ? item.slug : '') === String(slug);
        });

        state.templateImporter.actionLoadingId = '';
        state.templateImporter.fullRemoteError = '';
        state.templateImporter.errorMessage = '';
        state.templateImporter.fullImportConfirmOpen = true;
        state.templateImporter.fullImportCompleted = false;
        state.templateImporter.fullImportPendingFileName = displayName || slug;
        state.templateImporter.fullImportPendingRemoteSlug = String(slug);
        state.templateImporter.fullImportPendingFeatures = pendingKit && Array.isArray(pendingKit.features) ? pendingKit.features : [];
        state.templateImporter.fullImportPendingWhatImport = pendingKit && Array.isArray(pendingKit.what_will_import) ? pendingKit.what_will_import : [];
        state.templateImporter.fullImportPendingKitId = 0;
        state.templateImporter.fullImportProgress = {
            phase: 'idle',
            label: 'Click Start Import to continue.',
            current: 0,
            total: 0
        };
        render();
    }

    function startFullImportRemoteDownload(slug) {
        if (!slug) {
            return;
        }

        state.templateImporter.actionLoadingId = 'import-full-remote-' + String(slug);
        state.templateImporter.fullRemoteError = '';
        state.templateImporter.errorMessage = '';
        state.templateImporter.fullImportConfirmOpen = true;
        state.templateImporter.fullImportProgress = {
            phase: 'prepare',
            label: 'Downloading full site template package...',
            current: 0,
            total: 1
        };
        render();

        postAjax(
            'Wirakit_ti_import_full_import_remote_kit',
            { slug: slug },
            data.templateKitNonce || data.templateImporterNonce
        )
            .then(function (result) {
                if (!result || !result.success) {
                    var message = result && result.data && result.data.message ? result.data.message : 'Failed to prepare full site template.';
                    throw new Error(message);
                }

                var newKitId = result && result.data && result.data.templateKitId ? parseInt(result.data.templateKitId, 10) : 0;
                if (!newKitId) {
                    throw new Error('Invalid imported template kit ID.');
                }

                state.templateImporter.actionLoadingId = '';
                state.templateImporter.fullImportPendingRemoteSlug = '';
                prepareFullImportAfterUpload(newKitId);
            })
            .catch(function (error) {
                state.templateImporter.actionLoadingId = '';
                state.templateImporter.fullImportConfirmOpen = true;
                state.templateImporter.errorMessage = error && error.message ? error.message : 'Failed to prepare full site template.';
                state.templateImporter.fullImportProgress = {
                    phase: 'idle',
                    label: '',
                    current: 0,
                    total: 0
                };
                render();
            });
    }

    function uploadTemplateKitZipFromInput(inputId, successMessage, directFile) {
        if (state.templateImporter.uploading) {
            return;
        }

        var input = null;
        var file = directFile || null;
        if (!file) {
            input = document.getElementById(inputId || 'wira-ti-upload-file');
            if (!input || !input.files || !input.files.length) {
                state.templateImporter.errorMessage = 'Please choose a ZIP file first.';
                render();
                return;
            }
            file = input.files[0];
        }

        if (!file || !/\.zip$/i.test(file.name || '')) {
            state.templateImporter.errorMessage = 'Only .zip files are allowed.';
            render();
            return;
        }

        state.templateImporter.uploading = true;
        state.templateImporter.errorMessage = '';
        if (state.templateImporter.activeTab === 'full-import') {
            state.templateImporter.fullImportMessage = '';
            state.templateImporter.fullImportProgress = {
                phase: 'upload',
                label: 'Uploading ZIP file...',
                current: 0,
                total: 0
            };
        }
        render();

        postAjax('Wirakit_ti_upload_zip', { file: file }, data.templateKitNonce || data.templateImporterNonce)
            .then(function (result) {
                if (!result || !result.success) {
                    var message = result && result.data && result.data.message ? result.data.message : 'Failed to upload ZIP.';
                    throw new Error(message);
                }

                var newKitId = result && result.data && result.data.templateKitId ? parseInt(result.data.templateKitId, 10) : 0;
                state.templateImporter.uploading = false;
                if (state.templateImporter.activeTab === 'full-import') {
                    state.templateImporter.fullImportMessage = successMessage || '';
                }
                if (input) {
                    input.value = '';
                }
                state.templateImporter.fullImportPendingFile = null;

                if (state.templateImporter.activeTab === 'full-import' && newKitId) {
                    prepareFullImportAfterUpload(newKitId);
                    return;
                }

                state.templateImporter.activeTab = 'imported-template';
                ensureTemplateImporterLoaded(true);
            })
            .catch(function (error) {
                state.templateImporter.uploading = false;
                state.templateImporter.errorMessage = error && error.message ? error.message : 'Failed to upload ZIP.';
                render();
            });
    }

    function uploadTemplateKitZip() {
        uploadTemplateKitZipFromInput('wira-ti-upload-file', '');
    }

    function prepareFullImportAfterUpload(kitId) {
        if (!kitId) {
            state.templateImporter.errorMessage = 'Invalid template kit ID.';
            render();
            return;
        }

        state.templateImporter.selectedKitId = parseInt(kitId, 10) || 0;
        state.templateImporter.fullImportMessage = '2. Required Plugins and Elementor Settings';
        state.templateImporter.fullImportProgress = {
            phase: 'prepare',
            label: 'Checking required plugins...',
            current: 0,
            total: 1
        };
        render();

        var templatesPromise = postAjax(
            'Wirakit_ti_list_templates',
            { template_kit_id: state.templateImporter.selectedKitId },
            data.templateKitNonce || data.templateImporterNonce
        );
        var kitsPromise = postAjax(
            'Wirakit_ti_list_kits',
            {},
            data.templateKitNonce || data.templateImporterNonce
        );

        Promise.all([templatesPromise, kitsPromise]).then(function (responses) {
            var result = responses[0];
            var kitsResult = responses[1];
            if (!result || !result.success) {
                var message = result && result.data && result.data.message ? result.data.message : 'Failed to read required plugins.';
                throw new Error(message);
            }

            if (kitsResult && kitsResult.success) {
                var kits = Array.isArray(kitsResult.data && kitsResult.data.kits) ? kitsResult.data.kits : [];
                var matchedKit = kits.find(function (kit) {
                    return String(kit && kit.id) === String(state.templateImporter.selectedKitId);
                });
                if (matchedKit && matchedKit.title) {
                    state.templateImporter.fullImportPendingFileName = String(matchedKit.title);
                }
            }

            state.templateImporter.requiredPlugins = Array.isArray(result.data && result.data.required_plugins) ? result.data.required_plugins : [];
            state.templateImporter.elementorSettings = (result.data && result.data.elementor_settings && typeof result.data.elementor_settings === 'object')
                ? result.data.elementor_settings
                : { disable_default_colors: false, disable_default_fonts: false };

            if (state.templateImporter.requiredPlugins.length || (shouldShowWiraThemeSwitchChecklistRow() && !isTargetWiraThemeActive())) {
                state.templateImporter.fullImportAwaitingPluginStep = true;
                state.templateImporter.fullImportPendingKitId = state.templateImporter.selectedKitId;
                var selections = {};
                state.templateImporter.requiredPlugins.forEach(function (plugin) {
                    var key = getRequiredPluginSelectionKey(plugin);
                    if (!key) {
                        return;
                    }
                    selections[key] = (!plugin.installed || !plugin.active);
                });
                state.templateImporter.installModalSelections = selections;
                state.templateImporter.disableElementorDefaultColors = true;
                state.templateImporter.disableElementorDefaultFonts = true;
                var hasInstallablePlugins = state.templateImporter.requiredPlugins.some(function (plugin) {
                    return !plugin.installed || !plugin.active;
                });
                var colorReady = !!(state.templateImporter.elementorSettings && state.templateImporter.elementorSettings.disable_default_colors);
                var fontReady = !!(state.templateImporter.elementorSettings && state.templateImporter.elementorSettings.disable_default_fonts);
                state.templateImporter.fullImportMessage = (hasInstallablePlugins || !colorReady || !fontReady)
                    ? '2. Required Plugins and Elementor Settings'
                    : 'All required plugins and requirements are already installed.';
                render();
                return;
            }

            state.templateImporter.fullImportAwaitingPluginStep = false;
            state.templateImporter.fullImportPendingKitId = state.templateImporter.selectedKitId;
            state.templateImporter.fullImportMessage = '3. Ready to import templates.';
            state.templateImporter.fullImportProgress = {
                phase: 'prepare',
                label: 'Required plugins checked. You can now start template import.',
                current: 0,
                total: 1
            };
            render();
        }).catch(function (error) {
            state.templateImporter.errorMessage = error && error.message ? error.message : 'Failed preparing full site.';
            render();
        });
    }

    function refreshRequiredPluginsForKit(kitId) {
        if (!kitId) {
            return Promise.resolve();
        }

        return postAjax(
            'Wirakit_ti_list_templates',
            { template_kit_id: kitId },
            data.templateKitNonce || data.templateImporterNonce
        ).then(function (result) {
            if (!result || !result.success) {
                var message = result && result.data && result.data.message ? result.data.message : 'Failed to refresh required plugins.';
                throw new Error(message);
            }

            state.templateImporter.requiredPlugins = Array.isArray(result.data && result.data.required_plugins) ? result.data.required_plugins : [];
            state.templateImporter.elementorSettings = (result.data && result.data.elementor_settings && typeof result.data.elementor_settings === 'object')
                ? result.data.elementor_settings
                : state.templateImporter.elementorSettings;
            state.templateImporter.disableElementorDefaultColors = true;
            state.templateImporter.disableElementorDefaultFonts = true;
        });
    }

    function runFullImportFlow(kitId) {
        if (!kitId || state.templateImporter.fullImportRunning) {
            return;
        }

        state.templateImporter.fullImportRunning = true;
        state.templateImporter.errorMessage = '';
        state.templateImporter.fullImportMessage = 'Preparing templates...';
        state.templateImporter.fullImportProgress = {
            phase: 'prepare',
            label: 'Reading templates from kit...',
            current: 0,
            total: 0
        };
        render();

        postAjax(
            'Wirakit_ti_list_templates',
            { template_kit_id: kitId },
            data.templateKitNonce || data.templateImporterNonce
        ).then(function (result) {
            if (!result || !result.success) {
                var message = result && result.data && result.data.message ? result.data.message : 'Failed to load templates for full site.';
                throw new Error(message);
            }

            var templates = Array.isArray(result.data && result.data.templates) ? result.data.templates : [];
            if (!templates.length) {
                state.templateImporter.fullImportRunning = false;
                state.templateImporter.fullImportMessage = 'ZIP uploaded, but no templates found in kit.';
                state.templateImporter.fullImportProgress = {
                    phase: 'done',
                    label: 'No templates found in kit.',
                    current: 0,
                    total: 0
                };
                render();
                return;
            }

            var assignmentSteps = [
                { key: 'import-acf', label: 'Import ACF/SCF' },
                { key: 'assign-template-builder', label: 'Assign Template Builder' },
                { key: 'assign-metform', label: 'Assign MetForm' },
                { key: 'assign-template', label: 'Assign Template' },
                { key: 'assign-menu', label: 'Assign Menu' },
                { key: 'assign-front-page', label: 'Assign Front Page' }
            ];

            var total = templates.length + assignmentSteps.length;
            var completed = 0;
            var sequence = Promise.resolve();

            templates.forEach(function (template) {
                sequence = sequence.then(function () {
                    state.templateImporter.fullImportMessage = '1. Import template - ' + String(completed + 1) + '/' + String(total) + ': ' + String(template.name || template.id || 'Template');
                    state.templateImporter.fullImportProgress = {
                        phase: 'import',
                        label: state.templateImporter.fullImportMessage,
                        current: completed,
                        total: total
                    };
                    render();

                    return postAjax(
                        'Wirakit_ti_import_template',
                        {
                            template_kit_id: kitId,
                            template_id: template.id,
                            import_again: '0'
                        },
                        data.templateKitNonce || data.templateImporterNonce
                    ).then(function (importResult) {
                        if (!importResult || !importResult.success) {
                            var importMessage = importResult && importResult.data && importResult.data.message
                                ? importResult.data.message
                                : ('Failed importing template: ' + String(template.name || template.id));
                            throw new Error(importMessage);
                        }
                        completed += 1;
                        state.templateImporter.fullImportProgress = {
                            phase: 'import',
                            label: 'Imported template ' + String(completed) + '/' + String(total) + '.',
                            current: completed,
                            total: total
                        };
                    });
                });
            });

            assignmentSteps.forEach(function (step, index) {
                sequence = sequence.then(function () {
                    state.templateImporter.fullImportMessage = String(index + 2) + '. ' + step.label + '...';
                    state.templateImporter.fullImportProgress = {
                        phase: 'import',
                        label: state.templateImporter.fullImportMessage,
                        current: completed,
                        total: total
                    };
                    render();

                    return postAjax(
                        'Wirakit_ti_full_process_step',
                        {
                            template_kit_id: kitId,
                            step: step.key
                        },
                        data.templateKitNonce || data.templateImporterNonce
                    ).then(function (stepResult) {
                        if (!stepResult || !stepResult.success) {
                            var stepMessage = stepResult && stepResult.data && stepResult.data.message
                                ? stepResult.data.message
                                : ('Failed on step: ' + step.label);
                            throw new Error(stepMessage);
                        }

                        completed += 1;
                        state.templateImporter.fullImportProgress = {
                            phase: 'import',
                            label: String(index + 2) + '. ' + step.label + ' done.',
                            current: completed,
                            total: total
                        };
                    });
                });
            });

            return sequence.then(function () {
                state.templateImporter.fullImportRunning = false;
                state.templateImporter.fullImportConfirmOpen = true;
                state.templateImporter.fullImportCompleted = true;
                state.templateImporter.fullImportMessage = 'Import completed successfully. All steps finished.';
                state.templateImporter.fullImportProgress = {
                    phase: 'done',
                    label: state.templateImporter.fullImportMessage,
                    current: completed,
                    total: total
                };
                var importedKitId = parseInt(kitId, 10) || 0;
                if (importedKitId) {
                    postAjax(
                        'Wirakit_ti_delete_kit',
                        { template_kit_id: importedKitId },
                        data.templateKitNonce || data.templateImporterNonce
                    ).then(function () {
                        state.templateImporter.fullImportPendingKitId = 0;
                        state.templateImporter.selectedKitId = 0;
                        state.templateImporter.kits = (state.templateImporter.kits || []).filter(function (kit) {
                            return String(kit && kit.id) !== String(importedKitId);
                        });
                        render();
                    }).catch(function () {
                        render();
                    });
                } else {
                    render();
                }
            });
        }).catch(function (error) {
            state.templateImporter.fullImportRunning = false;
            state.templateImporter.errorMessage = error && error.message ? error.message : 'Failed to Install Template.';
            render();
        });
    }

    function openFullImportConfirmModal(inputId) {
        var input = document.getElementById(inputId || 'wira-ti-upload-file');
        if (!input || !input.files || !input.files.length) {
            state.templateImporter.errorMessage = 'Please choose a ZIP file first.';
            render();
            return;
        }

        var file = input.files[0];
        if (!file || !/\.zip$/i.test(file.name || '')) {
            state.templateImporter.errorMessage = 'Only .zip files are allowed.';
            render();
            return;
        }

        state.templateImporter.errorMessage = '';
        state.templateImporter.fullImportPendingInputId = inputId || 'wira-ti-upload-file';
        state.templateImporter.fullImportPendingFileName = file.name || '';
        state.templateImporter.fullImportPendingFile = file;
        state.templateImporter.fullImportConfirmOpen = true;
        state.templateImporter.fullImportCompleted = false;
        state.templateImporter.fullImportPendingFeatures = [];
        state.templateImporter.fullImportPendingWhatImport = [];
        state.templateImporter.fullImportProgress = {
            phase: 'idle',
            label: '',
            current: 0,
            total: 0
        };
        render();
    }

    function closeFullImportConfirmModal() {
        if (state.templateImporter.uploading || state.templateImporter.fullImportRunning) {
            return;
        }
        state.templateImporter.fullImportConfirmOpen = false;
        state.templateImporter.fullImportCancelConfirmOpen = false;
        state.templateImporter.fullImportPendingInputId = '';
        state.templateImporter.fullImportPendingFileName = '';
        state.templateImporter.fullImportPendingFile = null;
        state.templateImporter.fullImportPendingKitId = 0;
        state.templateImporter.fullImportPendingRemoteSlug = '';
        state.templateImporter.fullImportPendingFeatures = [];
        state.templateImporter.fullImportPendingWhatImport = [];
        state.templateImporter.fullImportAwaitingPluginStep = false;
        state.templateImporter.fullImportCompleted = false;
        state.templateImporter.installModalSelections = {};
        state.templateImporter.disableElementorDefaultColors = true;
        state.templateImporter.disableElementorDefaultFonts = true;
        state.templateImporter.fullImportProgress = {
            phase: 'idle',
            label: '',
            current: 0,
            total: 0
        };
        var input = document.getElementById('wira-ti-upload-file');
        if (input) {
            input.value = '';
        }
        render();
    }

    function requestFullImportCancelConfirmation() {
        if (state.templateImporter.uploading || state.templateImporter.fullImportRunning) {
            return;
        }
        if (!state.templateImporter.fullImportConfirmOpen) {
            return;
        }
        state.templateImporter.fullImportCancelConfirmOpen = true;
        render();
    }

    function closeFullImportCancelConfirmation() {
        state.templateImporter.fullImportCancelConfirmOpen = false;
        render();
    }

    function confirmFullImportCancelAndCleanup() {
        if (state.templateImporter.uploading || state.templateImporter.fullImportRunning) {
            return;
        }

        var kitId = parseInt(state.templateImporter.fullImportPendingKitId || 0, 10) || 0;
        state.templateImporter.fullImportCancelConfirmOpen = false;

        if (!kitId) {
            closeFullImportConfirmModal();
            return;
        }

        state.templateImporter.actionLoadingId = 'delete-kit-' + String(kitId);
        render();

        postAjax('Wirakit_ti_delete_kit', { template_kit_id: kitId }, data.templateKitNonce || data.templateImporterNonce)
            .then(function () {
                state.templateImporter.actionLoadingId = '';
                state.templateImporter.kits = (state.templateImporter.kits || []).filter(function (kit) {
                    return String(kit && kit.id) !== String(kitId);
                });
                closeFullImportConfirmModal();
            })
            .catch(function () {
                state.templateImporter.actionLoadingId = '';
                closeFullImportConfirmModal();
            });
    }

    function loadTemplatesByKit(kitId) {
        if (!kitId) {
            return;
        }

        state.templateImporter.selectedKitId = parseInt(kitId, 10) || 0;
        state.templateImporter.templatesLoading = true;
        state.templateImporter.templatesLoaded = false;
        state.templateImporter.templatesError = '';
        state.templateImporter.templates = [];
        state.templateImporter.requiredPlugins = [];
        state.templateImporter.installModalOpen = false;
        state.templateImporter.installModalError = '';
        state.templateImporter.installModalSelections = {};
        state.templateImporter.disableElementorDefaultColors = true;
        state.templateImporter.disableElementorDefaultFonts = true;
        render();

        postAjax('Wirakit_ti_list_templates', { template_kit_id: state.templateImporter.selectedKitId }, data.templateKitNonce || data.templateImporterNonce)
            .then(function (result) {
                if (!result || !result.success) {
                    var message = result && result.data && result.data.message ? result.data.message : 'Failed to load templates.';
                    throw new Error(message);
                }

                state.templateImporter.templatesLoading = false;
                state.templateImporter.templatesLoaded = true;
                state.templateImporter.templates = Array.isArray(result.data && result.data.templates) ? result.data.templates : [];
                state.templateImporter.requiredPlugins = Array.isArray(result.data && result.data.required_plugins) ? result.data.required_plugins : [];
                state.templateImporter.elementorSettings = (result.data && result.data.elementor_settings && typeof result.data.elementor_settings === 'object')
                    ? result.data.elementor_settings
                    : { disable_default_colors: false, disable_default_fonts: false };
                render();
            })
            .catch(function (error) {
                state.templateImporter.templatesLoading = false;
                state.templateImporter.templatesLoaded = false;
                state.templateImporter.templatesError = error && error.message ? error.message : 'Failed to load templates.';
                render();
            });
    }

    function deleteTemplateKit(kitId) {
        if (!kitId) {
            return;
        }

        if (!window.confirm('Delete this imported template kit permanently?')) {
            return;
        }

        state.templateImporter.actionLoadingId = 'delete-kit-' + String(kitId);
        state.templateImporter.errorMessage = '';
        render();

        postAjax('Wirakit_ti_delete_kit', { template_kit_id: kitId }, data.templateKitNonce || data.templateImporterNonce)
            .then(function (result) {
                if (!result || !result.success) {
                    var message = result && result.data && result.data.message ? result.data.message : 'Failed to delete template kit.';
                    throw new Error(message);
                }

                state.templateImporter.actionLoadingId = '';
                if (String(state.templateImporter.selectedKitId) === String(kitId)) {
                    state.templateImporter.selectedKitId = 0;
            state.templateImporter.templates = [];
            state.templateImporter.requiredPlugins = [];
        }
        ensureTemplateImporterLoaded(true);
            })
            .catch(function (error) {
                state.templateImporter.actionLoadingId = '';
                state.templateImporter.errorMessage = error && error.message ? error.message : 'Failed to delete template kit.';
                render();
            });
    }

    function importTemplateFromSelectedKit(templateId, importAgain) {
        var kitId = state.templateImporter.selectedKitId;
        if (!kitId) {
            return Promise.resolve();
        }

        state.templateImporter.actionLoadingId = 'import-template-' + String(templateId);
        state.templateImporter.templatesError = '';
        render();

        return postAjax(
            'Wirakit_ti_import_template',
            {
                template_kit_id: kitId,
                template_id: templateId,
                import_again: importAgain ? '1' : '0'
            },
            data.templateKitNonce || data.templateImporterNonce
        ).then(function (result) {
            if (!result || !result.success) {
                var message = result && result.data && result.data.message ? result.data.message : 'Failed to import template.';
                throw new Error(message);
            }

            state.templateImporter.actionLoadingId = '';
            loadTemplatesByKit(kitId);
        }).catch(function (error) {
            state.templateImporter.actionLoadingId = '';
            state.templateImporter.templatesError = error && error.message ? error.message : 'Failed to import template.';
            render();
        });
    }

    function importAllTemplatesFromSelectedKit() {
        var templates = state.templateImporter.templates || [];
        var kitId = state.templateImporter.selectedKitId;
        if (!kitId || !templates.length || state.templateImporter.importingAll) {
            return;
        }

        state.templateImporter.importingAll = true;
        state.templateImporter.templatesError = '';
        render();

        var sequence = Promise.resolve();
        templates.forEach(function (template) {
            sequence = sequence.then(function () {
                return postAjax(
                    'Wirakit_ti_import_template',
                    {
                        template_kit_id: kitId,
                        template_id: template.id,
                        import_again: '0'
                    },
                    data.templateKitNonce || data.templateImporterNonce
                ).then(function (result) {
                    if (!result || !result.success) {
                        var message = result && result.data && result.data.message ? result.data.message : ('Failed to import template: ' + (template.name || template.id));
                        throw new Error(message);
                    }
                });
            });
        });

        sequence.then(function () {
            state.templateImporter.importingAll = false;
            loadTemplatesByKit(kitId);
        }).catch(function (error) {
            state.templateImporter.importingAll = false;
            state.templateImporter.templatesError = error && error.message ? error.message : 'Failed to import all templates.';
            render();
        });
    }

    function installRequiredPluginsForSelectedKit() {
        var kitId = state.templateImporter.selectedKitId;
        if (!kitId || state.templateImporter.installingRequiredPlugins) {
            return;
        }

        var selectedPlugins = Object.keys(state.templateImporter.installModalSelections || {}).filter(function (key) {
            return !!state.templateImporter.installModalSelections[key];
        });
        var switchToWiraTheme = !!state.templateImporter.switchToWiraTheme;
        var disableColors = !!state.templateImporter.disableElementorDefaultColors;
        var disableFonts = !!state.templateImporter.disableElementorDefaultFonts;

        state.templateImporter.installingRequiredPlugins = true;
        state.templateImporter.installModalError = '';
        state.templateImporter.templatesError = '';
        render();

        postAjax(
            'Wirakit_ti_install_required_plugins',
            {
                template_kit_id: kitId,
                selected_plugins: JSON.stringify(selectedPlugins),
                switch_to_wira_theme: switchToWiraTheme ? '1' : '0',
                disable_default_colors: disableColors ? '1' : '0',
                disable_default_fonts: disableFonts ? '1' : '0'
            },
            data.templateKitNonce || data.templateImporterNonce
        )
            .then(function (result) {
                if (!result || !result.success) {
                    var message = result && result.data && result.data.message ? result.data.message : 'Failed to refresh required plugin status.';
                    throw new Error(message);
                }

                state.templateImporter.installingRequiredPlugins = false;

                if (result.data && Array.isArray(result.data.required_plugins)) {
                    state.templateImporter.requiredPlugins = result.data.required_plugins;
                }
                state.templateImporter.elementorSettings = (result.data && result.data.elementor_settings && typeof result.data.elementor_settings === 'object')
                    ? result.data.elementor_settings
                    : state.templateImporter.elementorSettings;
                state.templateImporter.disableElementorDefaultColors = true;
                state.templateImporter.disableElementorDefaultFonts = true;
                if (result.data && result.data.wira_theme && typeof result.data.wira_theme === 'object') {
                    data.targetWiraThemeActive = !!result.data.wira_theme.active;
                    data.activeThemeSlug = result.data.wira_theme.active_slug || data.activeThemeSlug;
                    data.activeTemplateSlug = result.data.wira_theme.active_template || data.activeTemplateSlug;
                    data.activeThemeName = result.data.wira_theme.active_name || data.activeThemeName;
                    state.templateImporter.switchToWiraTheme = !data.targetWiraThemeActive && !!data.shouldSwitchToWiraThemeForFullImport;
                }

                if (result.data && Array.isArray(result.data.unmet_required_plugins) && result.data.unmet_required_plugins.length) {
                    state.templateImporter.installModalError = (result.data && result.data.message) ? String(result.data.message) : 'Some required plugins are missing or inactive.';
                    render();
                    return;
                }

                state.templateImporter.installModalOpen = false;
                state.templateImporter.installModalError = '';
                state.templateImporter.installModalSelections = {};

                if (state.templateImporter.fullImportAwaitingPluginStep) {
                    refreshRequiredPluginsForKit(kitId).then(function () {
                        state.templateImporter.fullImportMessage = '2. Plugin settings applied. You can install more plugins or go to next step.';
                        state.templateImporter.fullImportProgress = {
                            phase: 'prepare',
                            label: 'Plugin step has been updated.',
                            current: 0,
                            total: 1
                        };
                        render();
                    }).catch(function (refreshError) {
                        state.templateImporter.installModalError = refreshError && refreshError.message ? refreshError.message : 'Failed to refresh plugin status.';
                        render();
                    });
                    return;
                }
                loadTemplatesByKit(kitId);
            })
            .catch(function (error) {
                state.templateImporter.installingRequiredPlugins = false;
                state.templateImporter.installModalError = error && error.message ? error.message : 'Failed to refresh required plugin status.';
                render();
            });
    }

    root.addEventListener('click', function (event) {
        var routeEl = event.target.closest('[data-route]');
        if (routeEl) {
            event.preventDefault();
            setPath(routeEl.getAttribute('data-route'));
            return;
        }

        var tiTabEl = event.target.closest('[data-ti-tab]');
        if (tiTabEl) {
            event.preventDefault();
            var requestedTiTab = tiTabEl.getAttribute('data-ti-tab') || 'full-import';
            state.templateImporter.activeTab = requestedTiTab;
            state.templateImporter.errorMessage = '';
            if (state.templateImporter.activeTab !== 'full-import') {
                state.templateImporter.fullImportMessage = '';
            }
            if (state.templateImporter.activeTab === 'imported-template') {
                ensureTemplateImporterLoaded();
            } else if (state.templateImporter.activeTab === 'browse-demo') {
                ensureRemoteBrowseLoaded();
            } else if (state.templateImporter.activeTab === 'full-import') {
                ensureFullImportRemoteLoaded();
            }
            render();
            return;
        }

        var tiRefreshEl = event.target.closest('[data-ti-refresh-kits]');
        if (tiRefreshEl) {
            event.preventDefault();
            ensureTemplateImporterLoaded(true);
            return;
        }

        var tiBrowseRefreshEl = event.target.closest('[data-ti-browse-refresh]');
        if (tiBrowseRefreshEl) {
            event.preventDefault();
            state.templateImporter.browsePage = 1;
            ensureRemoteBrowseLoaded(true);
            return;
        }

        var tiFullBrowseRefreshEl = event.target.closest('[data-ti-full-browse-refresh]');
        if (tiFullBrowseRefreshEl) {
            event.preventDefault();
            state.templateImporter.fullImportPage = 1;
            ensureFullImportRemoteLoaded(true);
            return;
        }

        var tiPageEl = event.target.closest('[data-ti-page]');
        if (tiPageEl) {
            event.preventDefault();
            var pageKind = tiPageEl.getAttribute('data-ti-page') || '';
            var nextPage = parseInt(tiPageEl.getAttribute('data-ti-page-number') || '1', 10) || 1;
            if ('browse' === pageKind) {
                state.templateImporter.browsePage = nextPage;
            } else if ('full-import' === pageKind) {
                state.templateImporter.fullImportPage = nextPage;
            }
            render();
            return;
        }

        var tiCoreFilterToggleEl = event.target.closest('[data-ti-core-filter-toggle]');
        if (tiCoreFilterToggleEl) {
            event.preventDefault();
            state.templateImporter.fullImportCoreFilterOpen = !state.templateImporter.fullImportCoreFilterOpen;
            render();
            return;
        }

        if (
            state.templateImporter.fullImportCoreFilterOpen &&
            !event.target.closest('[data-ti-core-filter-popover]') &&
            !event.target.closest('[data-ti-core-filter-toggle]')
        ) {
            state.templateImporter.fullImportCoreFilterOpen = false;
            if (!event.target.closest('button, a, input, label, [data-route], [data-ti-tab]')) {
                render();
                return;
            }
        }

        var tiViewKitEl = event.target.closest('[data-ti-view-kit]');
        if (tiViewKitEl) {
            event.preventDefault();
            loadTemplatesByKit(tiViewKitEl.getAttribute('data-ti-view-kit'));
            return;
        }

        var tiBackListEl = event.target.closest('[data-ti-back-list]');
        if (tiBackListEl) {
            event.preventDefault();
            state.templateImporter.selectedKitId = 0;
            state.templateImporter.templates = [];
            state.templateImporter.templatesError = '';
            state.templateImporter.templatesLoaded = false;
            render();
            return;
        }

        var tiDeleteKitEl = event.target.closest('[data-ti-delete-kit]');
        if (tiDeleteKitEl) {
            event.preventDefault();
            deleteTemplateKit(tiDeleteKitEl.getAttribute('data-ti-delete-kit'));
            return;
        }

        var tiImportTemplateEl = event.target.closest('[data-ti-import-template]');
        if (tiImportTemplateEl) {
            event.preventDefault();
            importTemplateFromSelectedKit(tiImportTemplateEl.getAttribute('data-ti-import-template'), false);
            return;
        }

        var tiImportTemplateAgainEl = event.target.closest('[data-ti-import-template-again]');
        if (tiImportTemplateAgainEl) {
            event.preventDefault();
            importTemplateFromSelectedKit(tiImportTemplateAgainEl.getAttribute('data-ti-import-template-again'), true);
            return;
        }

        var tiImportAllEl = event.target.closest('[data-ti-import-all]');
        if (tiImportAllEl) {
            event.preventDefault();
            importAllTemplatesFromSelectedKit();
            return;
        }

        var tiInstallReqEl = event.target.closest('[data-ti-install-required-plugins]');
        if (tiInstallReqEl) {
            event.preventDefault();
            openInstallRequiredPluginsModal();
            return;
        }

        var tiInstallModalOverlayEl = event.target.closest('[data-ti-install-modal-overlay]');
        if (tiInstallModalOverlayEl) {
            var isBackdropClick = event.target === tiInstallModalOverlayEl;
            var isCloseControlClick = !!event.target.closest('[data-ti-install-modal-close-control]');
            if (isBackdropClick || isCloseControlClick) {
                event.preventDefault();
                closeInstallRequiredPluginsModal();
                return;
            }
        }

        var tiInstallModalSubmitEl = event.target.closest('[data-ti-install-modal-submit]');
        if (tiInstallModalSubmitEl) {
            event.preventDefault();
            installRequiredPluginsForSelectedKit();
            return;
        }

        var fullCancelModalOverlayEl = event.target.closest('[data-ti-full-import-cancel-modal-overlay]');
        if (fullCancelModalOverlayEl) {
            var fullCancelBackdropClick = event.target === fullCancelModalOverlayEl;
            var fullCancelNoClick = !!event.target.closest('[data-ti-full-import-cancel-no]');
            if (fullCancelBackdropClick || fullCancelNoClick) {
                event.preventDefault();
                closeFullImportCancelConfirmation();
                return;
            }
        }

        var fullCancelYesEl = event.target.closest('[data-ti-full-import-cancel-yes]');
        if (fullCancelYesEl) {
            event.preventDefault();
            confirmFullImportCancelAndCleanup();
            return;
        }

        var tiImportRemoteEl = event.target.closest('[data-ti-import-remote]');
        if (tiImportRemoteEl) {
            event.preventDefault();
            importRemoteKitBySlug(tiImportRemoteEl.getAttribute('data-ti-import-remote'));
            return;
        }

        var tiFullImportRemoteEl = event.target.closest('[data-ti-full-import-remote]');
        if (tiFullImportRemoteEl) {
            event.preventDefault();
            importFullImportRemoteKitBySlug(
                tiFullImportRemoteEl.getAttribute('data-ti-full-import-remote'),
                tiFullImportRemoteEl.getAttribute('data-ti-full-import-name') || ''
            );
            return;
        }

        var betaModalOverlayEl = event.target.closest('[data-ti-full-import-modal-overlay]');
        if (betaModalOverlayEl) {
            var betaIsBackdropClick = event.target === betaModalOverlayEl;
            var betaIsCloseClick = !!event.target.closest('[data-ti-full-import-modal-close]');
            var betaIsCancelClick = !!event.target.closest('[data-ti-full-import-modal-cancel]');
            if (betaIsBackdropClick || betaIsCloseClick || betaIsCancelClick) {
                event.preventDefault();
                if (state.templateImporter.fullImportCompleted) {
                    closeFullImportConfirmModal();
                } else {
                    requestFullImportCancelConfirmation();
                }
                return;
            }
        }

        var fullInstallEl = event.target.closest('[data-ti-full-import-install]');
        if (fullInstallEl) {
            event.preventDefault();
            installRequiredPluginsForSelectedKit();
            return;
        }

        var fullNextStepEl = event.target.closest('[data-ti-full-import-next-step]');
        if (fullNextStepEl) {
            event.preventDefault();
            state.templateImporter.fullImportAwaitingPluginStep = false;
            state.templateImporter.fullImportPendingKitId = parseInt(state.templateImporter.selectedKitId || state.templateImporter.fullImportPendingKitId || 0, 10) || 0;
            state.templateImporter.fullImportMessage = '3. Ready to import templates.';
            state.templateImporter.fullImportProgress = {
                phase: 'prepare',
                label: 'You can start template import now.',
                current: 0,
                total: 1
            };
            render();
            return;
        }

        var fullBackStepEl = event.target.closest('[data-ti-full-import-back-step]');
        if (fullBackStepEl) {
            event.preventDefault();
            state.templateImporter.fullImportAwaitingPluginStep = true;
            state.templateImporter.fullImportMessage = '2. Required Plugins and Elementor Settings';
            state.templateImporter.fullImportProgress = {
                phase: 'prepare',
                label: 'Configure plugin and Elementor options before template import.',
                current: 0,
                total: 1
            };
            render();
            return;
        }

        var fullCloseEl = event.target.closest('[data-ti-full-import-close]');
        if (fullCloseEl) {
            event.preventDefault();
            closeFullImportConfirmModal();
            return;
        }

        var betaStartEl = event.target.closest('[data-ti-full-import-modal-start]');
        if (betaStartEl) {
            event.preventDefault();
            var hasPendingKit = !!(parseInt(state.templateImporter.fullImportPendingKitId || 0, 10) || 0);
            var hasPendingRemoteSlug = !!String(state.templateImporter.fullImportPendingRemoteSlug || '');
            if (hasPendingKit) {
                runFullImportFlow(state.templateImporter.fullImportPendingKitId);
            } else if (hasPendingRemoteSlug) {
                startFullImportRemoteDownload(String(state.templateImporter.fullImportPendingRemoteSlug));
            } else {
                state.templateImporter.errorMessage = 'Choose a Full Site Template first.';
                render();
            }
            return;
        }

    });

    root.addEventListener('change', function (event) {
        var input = event.target;

        if (input.matches('#wira-ti-upload-file')) {
            if (state.templateImporter.activeTab === 'full-import') {
                openFullImportConfirmModal('wira-ti-upload-file');
            } else {
                uploadTemplateKitZip();
            }
            return;
        }

        if (input.matches('[data-ti-filter-browse]')) {
            state.templateImporter.browsePricingFilter = input.value || 'all';
            state.templateImporter.browsePage = 1;
            render();
            return;
        }

        if (input.matches('[data-ti-filter-full-import]')) {
            state.templateImporter.fullImportPricingFilter = input.value || 'all';
            state.templateImporter.fullImportPage = 1;
            render();
            return;
        }

        if (input.matches('[data-ti-core-feature-filter]')) {
            var featureKey = input.getAttribute('data-ti-core-feature-filter') || '';
            if (!state.templateImporter.fullImportCoreFilters) {
                state.templateImporter.fullImportCoreFilters = {};
            }
            if (featureKey) {
                state.templateImporter.fullImportCoreFilters[featureKey] = !!input.checked;
            }
            state.templateImporter.fullImportPage = 1;
            state.templateImporter.fullImportCoreFilterOpen = true;
            render();
            return;
        }

        if (input.matches('[data-ti-install-plugin-toggle]')) {
            var pluginKey = input.getAttribute('data-ti-install-plugin-toggle') || '';
            if (pluginKey) {
                state.templateImporter.installModalSelections[pluginKey] = !!input.checked;
            }
            render();
            return;
        }

        if (input.matches('[data-ti-wira-theme-active]')) {
            state.templateImporter.switchToWiraTheme = !!input.checked;
            render();
            return;
        }

        if (input.matches('[data-ti-disable-default-colors]')) {
            state.templateImporter.disableElementorDefaultColors = true;
            state.templateImporter.disableElementorDefaultFonts = true;
            render();
            return;
        }

        if (input.matches('[data-ti-disable-default-fonts]')) {
            state.templateImporter.disableElementorDefaultColors = true;
            state.templateImporter.disableElementorDefaultFonts = true;
            render();
            return;
        }
    });

    root.addEventListener('input', function (event) {
        var input = event.target;
        if (input.matches('[data-ti-search-browse]')) {
            state.templateImporter.browseSearch = input.value || '';
            state.templateImporter.browsePage = 1;
            renderWithBrowseSearchFocus();
            return;
        }
        if (input.matches('[data-ti-search-full-import]')) {
            state.templateImporter.fullImportBrowseSearch = input.value || '';
            state.templateImporter.fullImportPage = 1;
            renderWithFullImportSearchFocus();
            return;
        }
    });

    document.addEventListener('click', function (event) {
        var link = event.target.closest('#adminmenu a');
        if (!link || !link.href) {
            return;
        }

        var nextPath = getPathFromHref(link.href);
        if (!nextPath) {
            return;
        }

        event.preventDefault();
        setPath(nextPath);
    });

    window.addEventListener('popstate', function () {
        var url = new URL(window.location.href);
        setPath(url.searchParams.get('path') || 'starter-template', false);
    });

    window.addEventListener('beforeunload', function (event) {
        if (!state.templateImporter.fullImportRunning) {
            return;
        }
        event.preventDefault();
        event.returnValue = 'Template import is still running. Do not reload this page.';
        return event.returnValue;
    });

    // Canonicalize URL so Template Importer keeps its path.
    setAdminPath(state.path, false);

    if (state.path === 'starter-template') {
        ensureFullImportRemoteLoaded();
    }

    render();
})();
