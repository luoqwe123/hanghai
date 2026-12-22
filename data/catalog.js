/**
 * 产品目录数据源（纯前端，无后端依赖）
 *
 * 设计要点：
 * 1. CATEGORIES 是任意深度的树：每个节点都有 id / name / children，
 *    增加三级、四级分类只需继续嵌套 children，页面代码不用改。
 * 2. PRODUCTS 是平铺的产品表，通过 categoryId 关联到分类树的任意节点。
 * 3. 所有派生数据（路径、后代节点、筛选结果、搜索结果）都由下面的
 *    纯函数计算，页面层只消费 API，不直接遍历原始数据。
 *
 * 新增产品的最小改动：往 CATEGORIES 里加节点，往 PRODUCTS 里加一条记录。
 */
(function (global) {
    'use strict';

    /* ------------------------------------------------------------------ *
     * 1. 分类树：支持任意层级（一级 / 二级 / 三级 / 四级……）
     * ------------------------------------------------------------------ */
    var CATEGORIES = [
        {
            id: 'deck', name: '船用甲板设备', children: [
                {
                    id: 'deck-crane', name: '船用甲板起重机', children: [
                        { id: 'crane-fixed', name: '固定式甲板起重机' },
                        { id: 'crane-knuckle', name: '折臂式甲板起重机' }
                    ]
                },
                { id: 'anchor', name: '船锚' },
                {
                    id: 'anchor-chain', name: '船用锚链', children: [
                        { id: 'chain-48', name: '船用48mm锚链' },
                        { id: 'chain-73', name: '73mm锚链' },
                        { id: 'chain-87', name: '87mm锚链' }
                    ]
                },
                { id: 'winch', name: '海洋绞车' },
                {
                    id: 'windlass', name: '船用起锚机', children: [
                        { id: 'windlass-hyd', name: '液压起锚机' },
                        { id: 'windlass-electric', name: '电动起锚机' }
                    ]
                },
                { id: 'mooring', name: '系泊装置' },
                { id: 'mooring-chain', name: '船用系泊链' },
                {
                    id: 'lashing-fitting', name: '海运集装箱绑扎配件', children: [
                        { id: 'twistlock', name: '集装箱扭锁' },
                        { id: 'bridge-fitting', name: '桥码连接件' }
                    ]
                },
                {
                    id: 'davit', name: '船用吊艇架', children: [
                        { id: 'davit-single', name: '单臂式吊艇架' },
                        {
                            id: 'davit-a', name: 'A型吊艇架', children: [
                                { id: 'davit-a-hyd', name: '液压A型吊艇架' }
                            ]
                        }
                    ]
                },
                { id: 'rigging', name: '船用起重机索具设备' },
                { id: 'ladder', name: '船用梯子' }
            ]
        },
        {
            id: 'engine', name: '船用发动机及辅助设备', children: [
                { id: 'diesel-gen', name: '船用柴油机机组' },
                { id: 'engine-parts', name: '船用发动机备件' },
                {
                    id: 'cylinder-head', name: '船用发动机缸盖', children: [
                        { id: 'head-wartsila', name: '瓦锡兰发动机缸盖' },
                        { id: 'head-man', name: 'MAN B&W 发动机缸盖' },
                        { id: 'head-sulzer', name: '苏尔寿发动机缸盖' },
                        { id: 'head-yanmar', name: '洋马发动机缸盖' },
                        { id: 'head-mitsubishi', name: '三菱发动机缸盖' },
                        { id: 'head-daihatsu', name: '大发发动机缸盖' }
                    ]
                },
                {
                    id: 'cylinder-liner', name: '船用发动机缸套', children: [
                        { id: 'liner-wartsila', name: '瓦锡兰发动机缸套' },
                        { id: 'liner-man', name: 'MAN B&W 发动机缸套' },
                        { id: 'liner-sulzer', name: '苏尔寿发动机缸套' }
                    ]
                },
                {
                    id: 'propeller', name: '船用螺旋桨', children: [
                        { id: 'prop-bronze', name: '铜合金螺旋桨' },
                        { id: 'prop-stainless', name: '不锈钢螺旋桨' }
                    ]
                },
                { id: 'purifier', name: '海洋净化器和澄清器' },
                { id: 'shaft', name: '船用轴和轴承' },
                { id: 'gearbox', name: '船用变速器' },
                { id: 'oily-water', name: '船用油水分离器' },
                { id: 'outboard', name: '船用舷外发动机' }
            ]
        },
        {
            id: 'valve', name: '船用阀门', children: [
                { id: 'valve-globe', name: '船用截止阀' },
                { id: 'valve-check', name: '船用止回阀' },
                { id: 'valve-steam', name: '船用蒸汽疏水阀' },
                { id: 'valve-butterfly', name: '船用蝶阀' },
                { id: 'valve-gate', name: '船用闸阀' },
                { id: 'valve-ball', name: '船用球阀' },
                { id: 'valve-sickle', name: '船用镰刀阀' },
                { id: 'valve-safety', name: '船用安全阀' },
                { id: 'valve-control', name: '船用控制阀' },
                { id: 'valve-brass', name: '船用黄铜阀门' },
                { id: 'valve-api', name: '船用API标准阀门' }
            ]
        },
        {
            id: 'pump', name: '海洋泵', children: [
                { id: 'pump-brine', name: '盐水泵' },
                { id: 'pump-centrifugal', name: '船用离心泵' },
                { id: 'pump-submersible', name: '潜水泵' },
                { id: 'pump-plunger', name: '船用柱塞泵' },
                { id: 'pump-manual', name: '船用手动泵' },
                { id: 'pump-fuel', name: '船用燃油输送泵' },
                { id: 'pump-screw', name: '船用螺杆泵' },
                { id: 'pump-gear', name: '船用齿轮泵' },
                { id: 'pump-seal', name: '船用密封条' },
                { id: 'pump-gasket', name: '船用密封垫片' }
            ]
        },
        {
            id: 'fire', name: '船用消防设备', children: [
                { id: 'fire-controller', name: '船用控制器' },
                { id: 'fire-alarm', name: '船用报警器' },
                { id: 'fire-smoke', name: '船用烟雾探测器' },
                { id: 'fire-equipment', name: '海洋消防设备' },
                { id: 'fire-pump', name: '船用消防泵' },
                { id: 'fire-control', name: '船用级别控制系统' },
                { id: 'fire-beacon', name: '船用声光报警器' },
                { id: 'lifejacket', name: '船用救生衣' },
                { id: 'liferaft', name: '海洋救生筏' },
                { id: 'lifeboat', name: '海上救生艇' },
                { id: 'rescue-collective', name: '船用集体救生装置' }
            ]
        },
        {
            id: 'outfitting', name: '船舶舾装', children: [
                { id: 'outfitting-tee', name: '海洋三通' },
                { id: 'flange', name: '船用法兰' },
                { id: 'marine-window', name: '海洋之窗' },
                { id: 'manhole', name: '船用井盖' },
                { id: 'hatch', name: '船用舱口盖' },
                { id: 'gangway', name: '海上舷梯' },
                { id: 'grating', name: '船用钢格板' },
                { id: 'lighting', name: '船用照明' },
                { id: 'fender', name: '船用护舷和码头保险杠' },
                { id: 'anode', name: '船用牺牲阳极' },
                { id: 'aluminum', name: '铝制品' }
            ]
        },
        {
            id: 'hydraulic', name: '船用液压系统', children: [
                { id: 'hydraulic-motor', name: '船用液压马达' },
                { id: 'hydraulic-station', name: '船用液压站' },
                { id: 'hydraulic-pump', name: '船用液压泵' },
                { id: 'hydraulic-block', name: '船用液压阀块' },
                { id: 'hydraulic-cylinder', name: '船用液压油缸' },
                { id: 'hydraulic-steering', name: '船用液压舵机' },
                { id: 'hydraulic-winch', name: '船用液压绞车' },
                { id: 'hydraulic-door', name: '船用液压防水门' }
            ]
        },
        {
            id: 'comms', name: '船用通讯设备', children: [
                { id: 'rov', name: '遥控水下机器人' },
                { id: 'radio-device', name: '船用无线设备' },
                { id: 'radar', name: '船用雷达' },
                { id: 'ecdis', name: '船用电子海图' },
                { id: 'compass', name: '航海指南针' },
                { id: 'marine-radio', name: '海洋电台' },
                { id: 'weather', name: '船用气象仪' },
                { id: 'wiper', name: '船用挡风玻璃刮水器' },
                { id: 'horn', name: '船用信号喇叭' },
                { id: 'intercom', name: '船用对讲机' },
                { id: 'navigation', name: '船用导航设备' }
            ]
        }
    ];

    /* ------------------------------------------------------------------ *
     * 2. 产品表：一条记录对应一个叶子（或中间）分类
     *    subject / description / image / tags / specs 均可按需扩展字段
     * ------------------------------------------------------------------ */
    var PRODUCTS = [
        {
            id: 'p-deck-crane', name: '船用甲板起重机', categoryId: 'deck-crane',
            subject: '甲板货物吊装解决方案',
            description: '适用于货船与工程船的甲板起重机，结构紧凑、起重能力强，可按甲板空间定制臂长与基座形式。',
            image: 'assets/gsea/deck.jpg', tags: ['甲板', '起重机', '吊装'],
            specs: [['最大载荷', '20 t'], ['臂长', '12 m'], ['驱动方式', '液压 / 电动']]
        },
        {
            id: 'p-anchor', name: '船锚', categoryId: 'anchor',
            subject: '高握力船用锚',
            description: '铸钢与锻钢船锚，抓取力强、耐磨性能好，适用于大型货船及海工船舶。',
            image: 'assets/gsea/anchor.png', tags: ['锚', '锚泊'],
            specs: [['材质', '铸钢 / 锻钢'], ['重量', '1 t - 15 t']]
        },
        {
            id: 'p-chain-48', name: '船用48mm锚链', categoryId: 'chain-48',
            subject: '高强度锚链',
            description: '符合船级社规范的锚链产品，链环经热处理，具备良好的抗拉与耐疲劳性能。',
            image: 'assets/gsea/anchor.png', tags: ['锚链', '48mm'],
            specs: [['直径', '48 mm'], ['等级', 'AM2 / AM3']]
        },
        {
            id: 'p-winch', name: '海洋绞车', categoryId: 'winch',
            subject: '船用拖缆与起吊绞车',
            description: '单滚筒及双滚筒绞车，可配变频或液压驱动，广泛用于系泊、拖曳与甲板作业。',
            image: 'assets/gsea/winch.png', tags: ['绞车', '拖缆'],
            specs: [['拉力', '10 t - 60 t'], ['控制', '变频 / 液压']]
        },
        {
            id: 'p-windlass', name: '液压起锚机', categoryId: 'windlass-hyd',
            subject: '液压驱动起锚设备',
            description: '集成锚链轮、刹车与离合器的液压起锚机，起动平稳，适合自动化程度高的船舶。',
            image: 'assets/gsea/winch.png', tags: ['起锚机', '液压'],
            specs: [['驱动', '液压'], ['锚链规格', 'Ø28 - Ø60 mm']]
        },
        {
            id: 'p-twistlock', name: '集装箱扭锁', categoryId: 'twistlock',
            subject: '集装箱绑扎件',
            description: '用于集装箱堆码与固定的扭锁，操作简便，锁止可靠，可适配不同规格箱角件。',
            image: 'assets/gsea/mooring.png', tags: ['绑扎件', '扭锁', '集装箱'],
            specs: [['材质', '铸钢'], ['表面处理', '热镀锌']]
        },
        {
            id: 'p-davit-a-hyd', name: '液压A型吊艇架', categoryId: 'davit-a-hyd',
            subject: '四级分类示例产品',
            description: 'A 型吊艇架的液压驱动版本，可平稳释放与回收救生艇，适用于大型船舶的救生系统。',
            image: 'assets/gsea/liferaft.png', tags: ['吊艇架', '液压', '救生'],
            specs: [['驱动', '液压'], ['型式', 'A型']]
        },
        {
            id: 'p-engine-parts', name: '发动机备件', categoryId: 'engine-parts',
            subject: '柴油机关键零部件',
            description: '涵盖缸盖、缸套、活塞、气阀等发动机备件，为船舶动力系统提供稳定供应。',
            image: 'assets/gsea/engine.png', tags: ['发动机', '备件', '柴油机'],
            specs: [['适配品牌', '多品牌'], ['服务', '技术选型支持']]
        },
        {
            id: 'p-head-wartsila', name: '瓦锡兰发动机缸盖', categoryId: 'head-wartsila',
            subject: '发动机缸盖备件',
            description: '适用于瓦锡兰系列柴油机的缸盖，采用耐热合金材料，铸造与机加工精度高。',
            image: 'assets/gsea/engine.png', tags: ['缸盖', '瓦锡兰'],
            specs: [['适配机型', 'Wärtsilä 系列'], ['材质', '耐热铸铁']]
        },
        {
            id: 'p-propeller', name: '铜合金螺旋桨', categoryId: 'prop-bronze',
            subject: '船用推进螺旋桨',
            description: '铜合金精密铸造螺旋桨，叶型经过优化设计，推进效率高、抗气蚀性能好。',
            image: 'assets/gsea/propeller.png', tags: ['螺旋桨', '铜合金', '推进'],
            specs: [['材质', '锰铜合金'], ['叶片数', '4 - 5']]
        },
        {
            id: 'p-purifier', name: '海洋净化器和澄清器', categoryId: 'purifier',
            subject: '燃油与滑油净化设备',
            description: '高效离心分离设备，用于燃油、滑油净化，保障船舶动力系统长期稳定运行。',
            image: 'assets/gsea/electrical.png', tags: ['净化器', '澄清器', '油水'],
            specs: [['处理量', '按型号定制'], ['类型', '离心式']]
        },
        {
            id: 'p-valve-globe', name: '船用截止阀', categoryId: 'valve-globe',
            subject: '管路切断与调节',
            description: '船用截止阀用于管路介质的切断与流量调节，密封面耐磨，适用于蒸汽与水管路。',
            image: 'assets/gsea/butterfly.png', tags: ['阀门', '截止阀'],
            specs: [['口径', 'DN15 - DN300'], ['连接', '法兰 / 螺纹']]
        },
        {
            id: 'p-valve-check', name: '船用止回阀', categoryId: 'valve-check',
            subject: '防止介质倒流',
            description: '结构紧凑的船用止回阀，启闭灵敏，有效防止泵与管路中的介质回流。',
            image: 'assets/gsea/butterfly.png', tags: ['阀门', '止回阀'],
            specs: [['口径', 'DN20 - DN400'], ['材质', '铸钢 / 青铜']]
        },
        {
            id: 'p-valve-butterfly', name: '船用蝶阀', categoryId: 'valve-butterfly',
            subject: '大口径管路控制',
            description: '对夹与法兰式船用蝶阀，体积小、重量轻，适合大流量水路系统。',
            image: 'assets/gsea/butterfly.png', tags: ['阀门', '蝶阀'],
            specs: [['口径', 'DN50 - DN1200'], ['驱动', '手动 / 气动 / 电动']]
        },
        {
            id: 'p-valve-api', name: '船用API标准阀门', categoryId: 'valve-api',
            subject: '符合国际标准的阀门',
            description: '按 API 标准设计制造的船用阀门，适用于高要求工况，交付前进行严格压力测试。',
            image: 'assets/gsea/valveMain.png', tags: ['阀门', 'API', '标准'],
            specs: [['标准', 'API'], ['测试', '100% 压力测试']]
        },
        {
            id: 'p-pump-centrifugal', name: '船用离心泵', categoryId: 'pump-centrifugal',
            subject: '大流量船用泵',
            description: '卧式与立式离心泵，流量稳定、效率高，可用于压载、舱底及通用海水管路。',
            image: 'assets/gsea/pumpMain.png', tags: ['泵', '离心泵'],
            specs: [['流量', '20 - 800 m³/h'], ['材质', '铸铁 / 不锈钢']]
        },
        {
            id: 'p-pump-brine', name: '盐水泵', categoryId: 'pump-brine',
            subject: '耐腐蚀盐水输送',
            description: '针对高盐工况设计的输送泵，过流部件采用耐腐蚀材料，适用于冷藏船与水处理系统。',
            image: 'assets/gsea/pumpMain.png', tags: ['泵', '盐水泵', '防腐'],
            specs: [['介质', '海水 / 盐水'], ['材质', '青铜 / 双相钢']]
        },
        {
            id: 'p-pump-screw', name: '船用螺杆泵', categoryId: 'pump-screw',
            subject: '高粘度介质输送',
            description: '低脉动、低噪音的螺杆泵，适合燃油、滑油等高粘度介质的稳定输送。',
            image: 'assets/gsea/hydrPump.png', tags: ['泵', '螺杆泵', '滑油'],
            specs: [['粘度', '高粘度介质'], ['驱动', '电机 / 液压']]
        },
        {
            id: 'p-fire-pump', name: '船用消防泵', categoryId: 'fire-pump',
            subject: '消防水系统核心设备',
            description: '符合船级社要求的消防泵，启动迅速、供水稳定，可与消防总管系统联动。',
            image: 'assets/gsea/safety.jpg', tags: ['消防', '泵', '安全'],
            specs: [['流量', '按船级社规范'], ['驱动', '电动 / 柴油机']]
        },
        {
            id: 'p-liferaft', name: '海洋救生筏', categoryId: 'liferaft',
            subject: '海上救生设备',
            description: '充气式救生筏，配备完整救生属具，具备良好的稳定性与快速释放性能。',
            image: 'assets/gsea/liferaft.png', tags: ['救生', '救生筏'],
            specs: [['乘员', '6 - 25 人'], ['认证', 'SOLAS']]
        },
        {
            id: 'p-lifeboat', name: '海上救生艇', categoryId: 'lifeboat',
            subject: '封闭式救生艇',
            description: '全封闭耐火救生艇，配备自扶正与推进系统，适用于各类远洋船舶。',
            image: 'assets/gsea/lifeboat.png', tags: ['救生', '救生艇'],
            specs: [['乘员', '按型号定制'], ['材质', '玻璃钢']]
        },
        {
            id: 'p-fender', name: '船用护舷', categoryId: 'fender',
            subject: '码头靠泊防护',
            description: '充气式与泡沫式护舷，吸收靠泊冲击能量，保护船体与码头设施。',
            image: 'assets/gsea/fender.png', tags: ['护舷', '靠泊', '防护'],
            specs: [['类型', '充气 / 泡沫'], ['尺寸', '可定制']]
        },
        {
            id: 'p-hyd-motor', name: '船用液压马达', categoryId: 'hydraulic-motor',
            subject: '液压动力执行元件',
            description: '提供多种排量的船用液压马达，扭矩输出平稳，适用于甲板机械与舵机系统。',
            image: 'assets/gsea/motorMain.webp', tags: ['液压', '马达'],
            specs: [['品牌', 'HMC / 丹佛斯 / 力士乐'], ['认证', 'CCS / LR / DNV']]
        },
        {
            id: 'p-hyd-pump', name: '船用液压泵', categoryId: 'hydraulic-pump',
            subject: '液压系统动力源',
            description: '齿轮泵、柱塞泵等船用液压泵，容积效率高，适用于连续工作的液压系统。',
            image: 'assets/gsea/hydrPump.png', tags: ['液压', '泵'],
            specs: [['类型', '齿轮 / 柱塞'], ['压力', '按系统定制']]
        },
        {
            id: 'p-radar', name: '船用雷达', categoryId: 'radar',
            subject: '航行避碰雷达',
            description: '船用导航雷达，探测距离远、目标分辨能力强，可与电子海图系统联动。',
            image: 'assets/gsea/electrical.png', tags: ['通讯', '雷达', '导航'],
            specs: [['显示', '彩色液晶'], ['探测距离', '按型号定制']]
        }
    ];

    /* ------------------------------------------------------------------ *
     * 3. 站点内容：品牌、导航、首页与页脚文案
     *    模板只负责渲染，具体内容全部在这里维护，等价于 CMS 的内容模型。
     * ------------------------------------------------------------------ */
    var SITE = {
        brand: '戈西海洋',
        brandEn: 'Gosea Marine',
        logo: 'logo.png',
        footerLogo: 'siteLogo.png',
        favicon: 'favicon.png',
        fallbackImage: 'img.jpg',
        phone: '+86-411-8683 8503',
        phoneHref: 'tel:+8641186838503',
        email: 'sales_18@goseamarine.com',
        address: '中国上海市奉贤区望远南路1288弄80号1904室和1909室',
        fax: '+86-411-86807153',
        copyright: '版权所有 © 2010 – 2026 戈西海洋 – 保留所有权利。',
        seo: {
            homeTitle: '最佳船舶设备及零件供应商 - 戈西海洋',
            homeDescription: '戈西海洋提供船用泵、船用阀门、甲板设备、液压系统等船舶设备及零件，服务全球船东与造船厂。',
            keywords: '船舶设备,船用零件,戈西海洋'
        },
        nav: [
            { label: '船用零件', mega: true },
            {
                label: '海上钻井平台',
                dropdown: 'offshore',
                items: [
                    { label: '平台甲板设备', href: '#/category/deck' },
                    { label: '平台动力设备', href: '#/category/engine' },
                    { label: '平台液压系统', href: '#/category/hydraulic' },
                    { label: '查看全部设备', href: '#/sitemap' }
                ]
            },
            { label: '博客', href: '#/blog' },
            { label: '共享项目', href: '#/projects' }
        ],
        pages: {
            blog: {
                title: '博客',
                lead: '分享船舶设备选型、安装维护与行业应用经验。',
                blocks: [
                    { title: '船用泵选型要点', text: '根据介质、流量、扬程和安装空间确定泵型，海水工况需重点关注过流部件的耐腐蚀性能。' },
                    { title: '锚链日常检查', text: '定期检查链环磨损、变形和锈蚀情况，并按船级社要求做好记录与更换计划。' }
                ]
            },
            projects: {
                title: '共享项目',
                lead: '面向船东、船厂与海工公司的设备配套及改造项目。',
                blocks: [
                    { title: '甲板设备成套供应', text: '为新建和改装船舶提供起重机、绞车、锚机及系泊设备的成套选型与交付。' },
                    { title: '液压系统改造', text: '针对老旧设备提供液压站、油缸、马达及管路的替换方案，提升系统稳定性。' }
                ]
            }
        },
        home: {
            hero: {
                kicker: '10 +多年经验',
                title: '船舶零件厂',
                text: '与 80 多个国家/地区的船东和造船厂建立了长期合作关系。',
                primary: { label: '了解更多', href: '#/about' },
                secondary: { label: '获取报价', href: '#/contact' },
                image: 'heroLashing.webp',
                features: [
                    { value: '50,00+', label: '海产品', text: '无论是购买单个部件还是完整的解决方案，您都将获得同样优质的服务。' },
                    { value: '核心', label: '质量是我们的核心', text: '最好的货船、冷藏加工船、渔船需要最好的船用零部件产品。' },
                    { value: '24/7', label: '友好的在线客服', text: '电话：[86]0411-8683 8503\n电子邮箱：sales_18@goseamarine.com' }
                ]
            },
            catalog: {
                title: '产品目录',
                lead: '按分类逐级浏览，点击分类即可在当前模板中查看该分类的全部产品。'
            },
            features: {
                title: '特色分类',
                items: [
                    { categoryId: 'pump', icon: 'pump.webp', image: 'pumpMain.png', name: '海洋泵', text: '船用和造船用泵必须满足特定要求。了解适用于船舶应用的泵类型及其应用，所有类型的泵技术。' },
                    { categoryId: 'valve', icon: 'valve.webp', image: 'valveMain.png', name: '船用阀门', text: '查看我们以具有竞争力的价格选择的船用止回阀、蒸汽疏水阀、蝶阀、闸阀和球阀。' },
                    { categoryId: 'propeller', icon: 'propIcon.png', image: 'propMain.png', name: '船用螺旋桨', text: '铜合金、不锈钢、镍基合金、碳纤维复合材料等各类船用螺旋桨产品。' },
                    { categoryId: 'hydraulic-motor', icon: 'motorIcon.png', image: 'motorMain.webp', name: '船用液压马达', text: 'HMC、丹佛斯、力士乐、斯塔福德等品牌，通过多家船级社型式认可。' }
                ]
            },
            stats: [
                { href: '#/category/deck', image: 'heroDeck.webp', value: '10年+', title: '船用零件<br>生产经验' },
                { href: '#/sitemap', image: 'heroCargo.webp', value: '持续稳定', title: '一站式供应' }
            ],
            equipment: {
                title: '船舶设备出售',
                items: [
                    { categoryId: 'deck', image: 'deck.jpg', en: 'MARINE DECK EQUIPMENT', name: '船用甲板设备', cta: '甲板设备 →' },
                    { categoryId: 'fire', image: 'safety.jpg', en: 'MARINE SAFETY EQUIPMENT', name: '海上安全设备', cta: '安全设备 →' },
                    { categoryId: 'engine', image: 'engineEquip.jpg', en: 'MARINE ENGINE EQUIPMENT', name: '船用发动机辅助设备', cta: '船用发动机设备 →' }
                ]
            },
            products: { title: '热门产品', limit: 12 },
            about: {
                title: '最佳船舶设备供应商',
                image: 'heroBoat.png',
                paragraphs: [
                    '为了确保您的船舶始终保持最佳状态，请到戈西海洋选购我们最优质的产品。我们的主要产品包括船用泵、船用阀门、锚机、锚链、甲板吊装设备等等。每一批货物在生产前，我们都会进行详细的技术确认；发货前，我们的专业工程团队也会进行严格的检验，以确保所有交付的货物都达到最佳品质。',
                    '十多年来，我们凭借稳定的生产资源和完善的产品质量管理体系，不断提升供应能力。正因如此，我们才能与众多世界知名的船东和船厂开展合作。'
                ],
                cta: { label: '联系我们', href: '#/contact' }
            },
            support: {
                title: '需要帮忙？致电我们的支持 24/7',
                emailLabel: 'sales_18@goseamarine.com'
            }
        },
        footer: {
            description: '专业船舶设备及零件一站式供应商',
            categoryLimit: 3,
            columns: [
                { title: '相关资源', links: [
                    { label: '站点地图', href: '#/sitemap' },
                    { label: '关于我们', href: '#/about' },
                    { label: '热门产品', href: '#/products' }
                ] },
                { title: '支持', links: [
                    { label: '获取免费样品', href: '#/contact' },
                    { label: '联系我们', href: '#/contact' },
                    { label: '订购帮助', href: '#/contact' }
                ] }
            ],
            note: '产品目录基于内容数据动态渲染，便于统一维护。'
        }
    };

    /* ------------------------------------------------------------------ *
     * 4. 索引与查询 API
     * ------------------------------------------------------------------ */
    var categoryIndex = {};

    function buildIndex(nodes, parentId, level) {
        nodes.forEach(function (node) {
            node.parentId = parentId;
            node.level = level;
            categoryIndex[node.id] = node;
            if (node.children && node.children.length) {
                buildIndex(node.children, node.id, level + 1);
            }
        });
    }
    buildIndex(CATEGORIES, null, 1);

    function getCategory(id) {
        return categoryIndex[id] || null;
    }

    /** 从一级分类到当前节点的完整路径 */
    function getPath(id) {
        var path = [];
        var node = getCategory(id);
        while (node) {
            path.unshift(node);
            node = node.parentId ? getCategory(node.parentId) : null;
        }
        return path;
    }

    function getPathNames(id) {
        return getPath(id).map(function (node) { return node.name; });
    }

    /** 当前节点的所有后代 id（递归，层级数不限） */
    function getDescendantIds(id) {
        var result = [];
        var node = getCategory(id);
        if (!node) { return result; }
        function walk(children) {
            children.forEach(function (child) {
                result.push(child.id);
                if (child.children && child.children.length) { walk(child.children); }
            });
        }
        if (node.children) { walk(node.children); }
        return result;
    }

    /** 按分类筛选产品；默认包含所有后代分类的产品 */
    function getProductsByCategory(id, includeDescendants) {
        if (!getCategory(id)) { return []; }
        var include = includeDescendants !== false;
        var ids = [id];
        if (include) { ids = ids.concat(getDescendantIds(id)); }
        var set = {};
        ids.forEach(function (item) { set[item] = true; });
        return PRODUCTS.filter(function (product) { return set[product.categoryId]; });
    }

    function normalize(text) {
        return String(text || '').toLowerCase().replace(/\s+/g, ' ').trim();
    }

    /**
     * 搜索产品：多个关键词用空格分隔，需全部命中。
     * 匹配字段：名称（权重高）、主题、标签、描述、分类路径。
     */
    function searchProducts(query, limit) {
        var terms = normalize(query).split(' ').filter(Boolean);
        if (!terms.length) { return []; }
        var max = limit || 30;

        return PRODUCTS.map(function (product) {
            var name = normalize(product.name);
            var subject = normalize(product.subject);
            var tags = normalize((product.tags || []).join(' '));
            var description = normalize(product.description);
            var path = normalize(getPathNames(product.categoryId).join(' '));

            if (!terms.every(function (term) {
                return name.indexOf(term) > -1 || subject.indexOf(term) > -1 ||
                    tags.indexOf(term) > -1 || description.indexOf(term) > -1 ||
                    path.indexOf(term) > -1;
            })) {
                return null;
            }

            var score = 0;
            terms.forEach(function (term) {
                if (name.indexOf(term) > -1) { score += 5; }
                if (subject.indexOf(term) > -1) { score += 3; }
                if (tags.indexOf(term) > -1) { score += 2; }
                if (description.indexOf(term) > -1) { score += 1; }
                if (path.indexOf(term) > -1) { score += 1; }
            });
            return { product: product, score: score };
        }).filter(Boolean).sort(function (a, b) {
            return b.score - a.score;
        }).slice(0, max).map(function (item) {
            return item.product;
        });
    }

    /** 搜索分类，方便在目录里快速定位节点 */
    function searchCategories(query, limit) {
        var term = normalize(query);
        if (!term) { return []; }
        var max = limit || 12;
        var matches = [];
        Object.keys(categoryIndex).forEach(function (id) {
            var node = categoryIndex[id];
            if (normalize(node.name).indexOf(term) > -1 ||
                normalize(getPathNames(id).join(' ')).indexOf(term) > -1) {
                matches.push(node);
            }
        });
        return matches.slice(0, max);
    }

    global.SITE = SITE;
    global.CATALOG = {
        categories: CATEGORIES,
        products: PRODUCTS,
        getCategory: getCategory,
        getPath: getPath,
        getPathNames: getPathNames,
        getDescendantIds: getDescendantIds,
        getProductsByCategory: getProductsByCategory,
        searchProducts: searchProducts,
        searchCategories: searchCategories
    };
})(window);
