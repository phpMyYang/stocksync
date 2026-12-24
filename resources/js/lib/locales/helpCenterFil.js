export const HELP_CENTER_FIL = {
    admin: [
        {
            title: 'Kalusugan ng Sistema, Utilities at Maintenance Mode',
            href: '/admin/dashboard',
            summary:
                'Subaybayan ang MariaDB, disk usage, runtime stack, aktibong sesyon, at queue jobs. Pamahalaan ang failed jobs at Maintenance Mode habang bukas ang Admin bypass.',
            steps: [
                'Suriin ang koneksyon ng MariaDB, paggamit ng storage, bersyon ng runtime stack, at dami ng aktibong sesyon.',
                'I-retry o burahin ang mga failed queue job at magpatakbo ng cache at system utilities.',
                'I-on ang Maintenance Mode na may abiso o i-force logout nang real-time ang mga non-admin session bago mag-upgrade o mag-restore.',
            ],
        },
        {
            title: 'Pamamahala ng Core Accounts at Seguridad sa Beripikasyon',
            href: '/admin/accounts',
            summary:
                'Gumawa ng System Admin at Operations Head accounts na may contact number, malakas na password, 1-hour single-use email verification, at agarang session revocation.',
            steps: [
                'Nagsisimulang Unverified ang bagong account at awtomatikong pinapadalhan ng branded 1-hour single-use verification email.',
                'Kapag in-edit ang detalye o ni-reset ang password, nagiging unverified ang account, awtomatikong nala-logout nang real-time via Reverb, at nagpapadala ng bagong verification link.',
                'Magtalaga ng 6-digit Override PIN para sa Operations Head (awtomatikong nabubura kapag ginawang Admin); hinaharangan ng sistema ang pag-demote, pag-deactivate, o pag-archive sa sarili o sa huling aktibong Admin.',
            ],
        },
        {
            title: 'Branding, Patakaran sa Seguridad at School Year Rollover',
            href: '/admin/settings',
            summary:
                'Mag-upload o mag-alis ng school logo, itakda ang contact details, header/footer ng resibo, Portal PIN lockout, retention days, at mga School Year.',
            steps: [
                'Awtomatikong lumalabas ang in-upload na logo sa buong sistema, sa mga napi-print na ulat/slip, at sa mga verification email.',
                'Gamitin ang inline Edit, Activate, Archive/Unarchive, o Move to Recycle Bin sa pamamahala ng School Year.',
                'Lahat ng POS shift, requisition, at student roster ay awtomatikong sumusunod sa aktibong School Year.',
            ],
        },
        {
            title: 'Immutable Audit Trail at Beripikadong Archives',
            href: '/admin/audit-logs',
            summary:
                'Suriin ang tamper-evident na tala ng lahat ng aksyon sa bawat role, mag-export ng CSV report, at ligtas na i-archive at linisin ang mga pasong tala.',
            steps: [
                'I-filter ang logs ayon sa keyword, module, role, actor, o petsa at tingnan ang buong detalye ng bawat event.',
                'Gamitin ang Export CSV (may confirmation modal) upang i-download ang naka-filter na audit logs.',
                'May 90-day minimum floor ang Archive & Prune Expired, nangangailangan ng ARCHIVE at Admin password, gumagawa muna ng SHA-256 verified CSV archive bago maglinis, at nagtatala ng permanenteng meta-log.',
            ],
        },
        {
            title: 'Database Backup at Restore (SHA-256 Verified)',
            href: '/admin/backups',
            summary:
                'Gumawa ng mariadb-dump snapshot, mag-upload ng off-site .SQL backup, suriin ang buong 64-character SHA-256 checksum, at ligtas na mag-restore.',
            steps: [
                'Tumatakbo ang daily auto-backup tuwing 02:00 (pinapanatili ang huling 7 auto-snapshot) bukod sa manual snapshots.',
                'Kopyahin ang buong 64-character SHA-256 hash sa isang click, mag-download ng off-site copy, o mag-upload ng .SQL backup para sa disaster recovery.',
                'Chine-check muna ang SHA-256, gumagawa ng pre_restore safety snapshot, at kailangan mag-type ng RESTORE. Permanenteng binubura sa disk ang deleted backup upang maiwasan ang DB-filesystem desync.',
            ],
        },
        {
            title: 'Recycle Bin at FK-Safe Retention Purge',
            href: '/admin/recycle-bin',
            summary:
                'Maghanap, mag-filter, mag-restore, o tuluyang magbura ng soft-deleted records habang pinoprotektahan ang mga talang naka-link sa kasaysayan ng operasyon.',
            steps: [
                'I-filter ang mga soft-deleted na tala ayon sa module o keyword bago ibalik sa aktibong listahan.',
                'Awtomatikong pinoprotektahan laban sa hard-delete ang mga record na ginagamit pa ng sales, stock ledger, o requisitions.',
                'Magpatakbo lamang ng expired purge kapag kumpirmadong hindi na kailangan ang mga talang lampas sa retention window.',
            ],
        },
        {
            title: 'Read-Only Support Inspection',
            href: '/admin/inspection',
            summary:
                'Suriin ang mga tala ng inventory, POS, requisition, at user sa read-only na Admin view para sa troubleshooting nang walang panganib ng aksidenteng pagbabago.',
            steps: [
                'Gamitin sa pagberipika ng mga discrepancy report mula sa Operations Head o Staff.',
                'Naka-disable ang lahat ng write/edit actions dito upang mapanatili ang mahigpit na role separation.',
            ],
        },
        {
            title: 'Account Profile at Seguridad ng Password',
            href: '/settings/profile',
            summary:
                'Panatilihing updated ang iyong Admin profile avatar, buong pangalan, email address, contact number, at password.',
            steps: [
                'I-update ang avatar, pangalan, email, at contact number sa Account Profile (kinakailangan ng muling beripikasyon kapag binago ang email).',
                'Palitan ang password sa Change Password gamit ang live Password Strength Indicator (8+ chars, uppercase, lowercase, numero, simbolo).',
            ],
        },
    ],
    head: [
        {
            title: 'Executive Dashboard at Live Monitor ng Staff',
            href: '/head/dashboard',
            summary:
                'Subaybayan ang arawan at buwanang benta sa POS, halaga ng imbentaryo, babala sa mababang stock, mga nakabinbing aprubasyon, at live na galaw sa counter.',
            steps: [
                'I-click ang anumang bilang sa Action Queue (Requisitions, Stock Adjustments, Voids, o Shifts) upang dumiretso sa nakabinbing pagsusuri.',
                'Tingnan ang mga bukas na POS shift at i-paginate ang huling 50 aksyon ng mga kawani sa Live Monitor ng Aktibidad gamit ang Reverb.',
            ],
        },
        {
            title: 'Mga Ulat at Analytics Center (CSV at A4 Print/PDF)',
            href: '/head/reports',
            summary:
                'Bumuo ng naka-filter na ulat para sa Benta sa POS, Halaga ng Imbentaryo, Stock Movement Ledger, Requisition ng Departamento, at Libreng Supplies.',
            steps: [
                'Piliin ang Uri ng Ulat, School Year, at Saklaw ng Petsa, at suriin muna ang confirmation modal bago pindutin ang Bumuo ng Ulat.',
                'Kumpleto ang rows sa I-export sa CSV (kasama ang buong Stock Movement Ledger lampas sa 500-row preview) na may proteksyon laban sa CSV formula injection.',
                'Gamitin ang I-print / I-save sa PDF para sa malinis at dark-mode-proof na A4 Landscape na ulat na may letterhead ng paaralan, KPI summary, umuulit na header, at lagdaan.',
            ],
        },
        {
            title: 'Master Katalogo ng Produkto at Bulk Actions',
            href: '/head/inventory/products',
            summary:
                'Pamahalaan ang mga produktong ibinebenta, office supplies, at libreng student kit na may puhunan/presyo, minimum stock threshold, at larawan.',
            steps: [
                'Mag-upload ng larawan ng produkto na may live preview, o alisin ang lumang larawan kapag nag-e-edit (magkatabi ang Cancel Editing at Save Changes sa ibaba).',
                'I-filter ayon sa keyword, kategorya, uri ng produkto, o estado ng stock, at pumili ng maramihan para sa Bulk Archive sa Recycle Bin.',
            ],
        },
        {
            title: 'Mga Kategorya ng Imbentaryo',
            href: '/head/inventory/categories',
            summary:
                'Isaayos ang mga produkto sa malinaw na kategorya na may active/inactive toggle para mas mabilis ang paghahanap at pag-uulat.',
            steps: [
                'Magdagdag, mag-edit, o mag-toggle ng aktibong estado ng kategorya at maghanap gamit ang search at status filter.',
                'Ilipat sa Admin Recycle Bin ang mga lumang kategoryang hindi na ginagamit.',
            ],
        },
        {
            title: 'Direktoryo ng Supplier at Tala ng Delivery',
            href: '/head/inventory/suppliers',
            summary:
                'Pamahalaan ang mga akreditadong supplier sa 2-row na layout na may green/red status dot, hiwalay na address at contact column, at bilang ng delivery.',
            steps: [
                'Magdagdag o mag-edit ng kumpanya, contact person, telepono, email, at address sa form sa itaas.',
                'Maghanap o mag-filter ayon sa estado sa talahanayan sa ibaba at subaybayan ang bilang ng stock-in delivery bawat supplier.',
            ],
        },
        {
            title: 'Digital Stock Card Ledger at Pagtanggap ng Stock-In',
            href: '/head/inventory/ledger',
            summary:
                'Itala ang mga bagong delivery mula sa supplier at suriin ang bawat galaw ng imbentaryo na may Balanse Bago → Bagong Balanse.',
            steps: [
                'Magtala ng Stock-In na may supplier, DR/Invoice reference number, at tala; awtomatikong hinaharangan ng ledger lock ang negative stock.',
                'I-filter ang talaan ayon sa produkto, uri ng galaw (POS Sale, Stock-In, Void Return, Adjustment, Requisition, Free Claim), o reference keyword.',
            ],
        },
        {
            title: 'Stock Adjustments at Pila ng Aprubasyon',
            href: '/head/inventory/adjustments',
            summary:
                'Magtala ng direktang koreksyon sa stock (sira, nawawala, paso, o audit variance) at suriin ang mga ulat na isinumite ng mga kawani.',
            steps: [
                'Maghanap at mag-filter ng Stock Adjustments ayon sa keyword, uri, at estado (Pending, Approved, Rejected).',
                'Maglagay ng puna bago aprubahan o tanggihan; ang naaprubahang adjustment ay awtomatikong nag-a-update ng stock at nagtatala sa ledger.',
            ],
        },
        {
            title: 'Napi-print na Barcode Sticker Labels',
            href: '/head/inventory/barcodes',
            summary:
                'Gumawa at mag-print ng maramihang Code128B barcode sticker sheet para sa mabilisang pag-scan sa POS checkout at stock-in.',
            steps: [
                'Maghanap ng aktibong produkto at itakda ang dami ng kopya bawat SKU (o gamitin ang Reset All to 1 / Clear All na may kumpirmasyon).',
                'Awtomatikong gumagana ang nabuong SKU barcode kahit walang nakalagay na manufacturer barcode.',
            ],
        },
        {
            title: 'Pagsusuri ng POS, Override PIN at Cash Remittance',
            href: '/head/pos',
            summary:
                'Itakda ang iyong 6-digit Override PIN, aprubahan o tanggihan ang POS void requests, beripikahin ang remittance ng saradong shift, at suriin ang mga resibo.',
            steps: [
                'I-update ang 6-digit Head Override PIN gamit ang kasalukuyang password para sa agarang pag-authorize ng POS void sa counter.',
                'Suriin ang idineklarang pera laban sa inaasahang pera at variance notes bago beripikahin ang shift, at gamitin ang Tingnan / I-print ang Resibo sa Mga Kamakailang Benta.',
            ],
        },
        {
            title: 'Direktoryo ng Departamento, Quota at Portal PIN',
            href: '/head/departments',
            summary:
                'Magrehistro ng departamento sa 2-row na layout na may hiwalay na column para sa Code, Buwanang Quota, at Seguridad ng PIN.',
            steps: [
                'Maglagay ng opsyonal na Buwanang Quota bawat departamento upang makita ang live na nagamit na halaga sa requisition review.',
                'I-rotate ang 6-digit Portal PIN (isang beses lang ipapakita at may one-click copy) o i-unlock ang departamentong naka-lock matapos ang maling pagsubok.',
            ],
        },
        {
            title: 'Requisition ng Departamento at A4 Issuance Slip',
            href: '/head/requisitions',
            summary:
                'Aprubahan, bahagyang aprubahan, o tanggihan ang online portal at walk-in supply requests na may monthly quota tracking, babala sa stock, at issuance slip.',
            steps: [
                'Bantayan ang live Monthly Quota badge at babala kapag mas mataas ang ia-approve kaysa sa kasalukuyang stock.',
                'Buksan ang View / Print Issuance Slip sa nailabas na requisition upang makita ang PIN o digital na pirma at mag-print ng malinis na A4 Portrait slip na may letterhead at 3-column na lagdaan.',
            ],
        },
        {
            title: 'Masterlist ng Estudyante (LRN, Strand, Suffix at CSV)',
            href: '/head/students',
            summary:
                'Pamahalaan ang listahan ng estudyante bawat School Year na may hiwalay na Student Number at required LRN, Suffix, required Strand, Section filter, at CSV import.',
            steps: [
                'Mag-enrol o mag-edit ng estudyante nang may Student Number, LRN, Buong Pangalan + Suffix, Baitang, Strand, at Seksyon, o mag-bulk archive ng napiling tala.',
                'I-download ang bagong CSV Template (kasama ang lrn, suffix, at strand), mag-upload para sa queued import na may Error CSV report, o mag-Export CSV ng naka-filter na listahan.',
            ],
        },
        {
            title: 'Kampanya ng Libreng Supplies at Student Claims',
            href: '/head/free-supplies',
            summary:
                'Bumuo ng bundle ng libreng kit na may petsa ng simula at pagtatapos, subaybayan ang porsyento ng paglabas, at tingnan ang estado bawat estudyante.',
            steps: [
                'Gumawa o mag-edit ng kampanya ayon sa Baitang, opsyonal na Seksyon, iskedyul ng petsa (hinaharangan ang release sa labas ng iskedyul), at dami ng bawat item.',
                'I-click ang Student Claims upang maghanap at mag-filter ng Claimed, Partial, at Unclaimed na estudyante ayon sa Student Number, LRN, Buong Pangalan, Strand, o Seksyon na may live syncing indicator.',
            ],
        },
        {
            title: 'Pamamahala ng Staff at Live Matrix ng Pahintulot',
            href: '/head/staff',
            summary:
                'Gumawa ng staff accounts na may malakas na password, email verification, agarang Reverb logout, at real-time na granular module permissions.',
            steps: [
                'Nagsisimulang Unverified ang bagong staff at pinapadalhan ng 1-hour single-use verification email; ang pag-edit o password reset ay agad nagla-logout via Reverb at nangangailangan ng re-verification.',
                'I-toggle ang access bawat module (POS, Libreng Kit, Dept Encode/Release, Stock-In) at pindutin ang Save Matrix; kung nasa inalis na module ang staff, ligtas siyang ire-redirect sa dashboard nang walang 403 error.',
            ],
        },
        {
            title: 'Account Profile at Seguridad ng Password',
            href: '/settings/profile',
            summary:
                'Panatilihing updated ang iyong Operations Head profile avatar, buong pangalan, email address, contact number, at password.',
            steps: [
                'I-update ang avatar, pangalan, email, at contact number sa Account Profile (kinakailangan ng muling beripikasyon kapag binago ang email).',
                'Palitan ang password sa Change Password gamit ang live Password Strength Indicator (8+ chars, uppercase, lowercase, numero, simbolo).',
            ],
        },
    ],
    staff: [
        {
            title: 'Pagbukas at Pagsara ng POS Shift',
            href: '/staff/pos',
            summary:
                'Ideklara ang iyong panimulang cash float bago magbenta, mag-scan ng barcode o maghanap ng produkto, at magsumite ng cash count sa dulo ng shift.',
            steps: [
                'Ilagay ang panimulang cash float upang magsimula ng shift.',
                'I-scan ang barcode ng produkto at pindutin ang Enter para agad maidagdag sa cart.',
                'Isara ang shift sa dulo ng araw at itala ang anumang paliwanag sa variance.',
            ],
        },
        {
            title: 'Mga POS Void Request at Head Override PIN',
            href: '/staff/pos',
            summary:
                'I-void ang natapos na resibo nang direkta gamit ang Head Override PIN o sa pamamagitan ng pagpapadala ng approval request sa Operations Head.',
            steps: [
                'Awtomatikong ibinabalik sa imbentaryo ang mga item at ina-update ang shift cash kapag naaprubahan ang void.',
            ],
        },
        {
            title: 'Pagtanggap ng Stock-In at Pag-ulat ng Sira',
            href: '/staff/stock-in',
            summary:
                'Itala nang direkta ang mga delivery mula sa supplier at magsumite ng ulat ng sirang o nawawalang gamit para sa Head.',
            steps: ['Laging ilagay ang DR/Invoice reference number kapag mayroon nito.'],
        },
        {
            title: 'Requisition ng Departamento at Libreng Student Kit',
            href: '/staff/requisitions',
            summary:
                'Magtala ng walk-in department request, beripikahin ang pickup gamit ang Dept PIN o pirma, at maglabas ng libreng kit na may double-claim protection.',
            steps: [
                'Awtomatikong binabantayan ng partial kit release ang natitirang balanse.',
                'Permanenteng naka-lock ang mga kumpletong student claim laban sa dobleng paglabas.',
            ],
        },
    ],
};
