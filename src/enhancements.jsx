import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapContainer, Marker, TileLayer, Tooltip, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import './enhancements.css';
import './employeeDirectory.css';
import { employeeDirectory } from './data/employeeDirectory.js';
import { organizationStructure } from './data/organizationDirectory.js';
import { bankCities, branchLabel, canonicalBranchId } from './data/bankLocations.js';
import { learning } from './data/learningModules.js';
import { storeProductTuples } from './data/storeManagement.js';
import { Localized, translateText as t } from './i18n.jsx';
import { DepositExpertTraining } from './components/DepositExpertTraining.jsx';

const cities = bankCities.map(city => ({
    ...city, branches: city.locations.map(location => [location.id, location.address.ru, location]),
}));

// Custom Leaflet marker: compact red pin with a selected-state animation.
function createCityIcon(selected) {
    return L.divIcon({
        className: 'city-marker-wrapper',
        html: `<span class="city-marker ${selected ? 'is-selected' : ''}"><span class="city-marker-dot"></span></span>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
    });
}

// Keep the map camera in sync with the selected city.
function MapCamera({ city, availableCities }) {
    const map = useMap();
    const previousCity = useRef(null);

    useEffect(() => {
        if (previousCity.current === null) {
            map.fitBounds(
                L.latLngBounds(availableCities.map((item) => item.coordinates)).pad(0.15),
                { padding: [24, 24], maxZoom: 7 },
            );
            previousCity.current = city.name;
            return;
        }

        if (previousCity.current !== city.name) {
            map.flyTo(city.coordinates, Math.max(map.getZoom(), 8), {
                animate: true,
                duration: 0.9,
            });
            previousCity.current = city.name;
        }
    }, [city, map, availableCities]);

    return null;
}

function LocalizedZoomControl({ language }) {
    const map = useMap();

    useEffect(() => {
        const control = L.control.zoom({
            zoomInTitle: language === 'ru' ? 'Увеличить масштаб' : 'Zoom in',
            zoomOutTitle: language === 'ru' ? 'Уменьшить масштаб' : 'Zoom out',
        });
        control.addTo(map);
        return () => control.remove();
    }, [language, map]);

    return null;
}

const descriptions = {
    'IT / Technology': 'Technology platforms and IT services.', 'Data Analysts': 'Data analysis and reporting support.', 'Contact Center': 'Customer enquiries and support.',
    Processing: 'Операцияal processing of banking transactions.', 'Anti-Fraud': 'Detection and prevention of suspicious activity.', Treasury: 'Treasury operations and liquidity management.', Payments: 'Payment services and operations.',
    'Credit Department': 'Credit processes and related services.', 'SME Banking': 'Banking services for small and medium businesses.', 'Corporate Marketing': 'Marketing support for corporate banking.', 'Retail Marketing': 'Marketing support for retail banking.', 'Branch Legal Department': 'Legal support for the branch network.',
    Marketing: 'Marketing support for bank branches and their customer outreach.',
    Compliance: 'Support for compliance with applicable requirements and internal policies.', 'Information Security': 'Protection of information and digital systems.', 'Risk Management': 'Identification and monitoring of risks.', HR: 'Recruitment, onboarding, and employee development.', 'Business Transformation': 'Business process improvement and change initiatives.', 'Online Lending': 'Online lending services and processes.',
};
export function MapSection({ initialView = 'employees', language = 'ru', employees = employeeDirectory, onBranchMentorship, branchScope }) {
    const availableCities = branchScope ? cities.map(c => ({ ...c, branches: c.branches.filter(b => canonicalBranchId(b[0]) === canonicalBranchId(branchScope)) })).filter(c => c.branches.length) : cities;
    const [view, setView] = useState(initialView);
    const [city, setCity] = useState(() => availableCities[0] || cities[0]);
    const [branch, setBranch] = useState(0);
    const [division, setDivision] = useState(null);
    const [department, setDepartment] = useState(null);
    const [zoom, setZoom] = useState(1);
    const [directoryMode, setDirectoryMode] = useState('organization');
    const org = organizationStructure(employees, !!branchScope);
    const [expandedDivisions, setExpandedDivisions] = useState(() => new Set(Object.keys(org)));
    const firstDivision = employees[0]?.division || Object.keys(org)[0];
    const [directoryDivision, setDirectoryDivision] = useState(firstDivision);
    const [directoryDepartment, setDirectoryDepartment] = useState(employees[0]?.department || org[firstDivision]?.[0] || '');
    const [employeeQuery, setEmployeeQuery] = useState('');
    const [activeEmployee, setActiveEmployee] = useState(null);
    const branchInfo = city.branches[branch] || city.branches[0];

    return (
        <Localized language={language}><section className="panel">
            <div className="section-head">
                <div>
                    <span className="eyebrow">ЗНАКОМСТВО С DEMIRBANK</span>
                    <h2>{view === 'employees' ? 'Справочник сотрудников' : 'Карта банка'}</h2>
                </div>
            </div>

            <div className="spec-switch">
                <button
                    className={view === 'branches' ? 'selected' : ''}
                    onClick={() => setView('branches')}
                >
                    Карта отделений
                </button>
                <button
                    className={view === 'employees' ? 'selected' : ''}
                    onClick={() => setView('employees')}
                >
                    Карта сотрудников
                </button>
            </div>

            {view === 'branches' ? (
                <>
                    <p className="muted panel-intro">
                        Выберите город на карте, чтобы посмотреть отделения DemirBank.
                    </p>

                    <div className="spec-map-layout">
                        <div className="real-map">
                            <MapContainer
                                center={[41.8, 74.7]}
                                zoom={7}
                                minZoom={6}
                                maxZoom={13}
                                scrollWheelZoom={true}
                                zoomControl={false}
                                className="leaflet-bank-map"
                            >
                                <TileLayer
                                    attribution={language === 'ru' ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> участники' : '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}
                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                />

                                {availableCities.map((item) => (
                                    <Marker
                                        key={item.name}
                                        position={item.coordinates}
                                        icon={createCityIcon(city.name === item.name)}
                                        eventHandlers={{
                                            click: () => {
                                                setCity(item);
                                                setBranch(0);
                                            },
                                        }}
                                    >
                                        <Tooltip
                                            permanent
                                            direction="top"
                                            offset={[0, -12]}
                                            className={`city-tooltip ${city.name === item.name ? 'active' : ''}`}
                                        >
                                            {t(item.name, language)}
                                        </Tooltip>
                                    </Marker>
                                ))}

                                <MapCamera city={city} availableCities={availableCities} />
                                <LocalizedZoomControl language={language} />
                            </MapContainer>

                            <div className="map-caption">
                                <span className="map-caption-dot" />
                                Отделения DemirBank
                            </div>
                        </div>

                        <aside className="branch-panel">
                    <span className="eyebrow">{t('ОТДЕЛЕНИЯ', language)} · {t(city.name, language).toUpperCase()}</span>
                            <h3>{t(city.name, language)}</h3>

                            <div className="bank-location-list">{city.branches.map((item, index) => (
                                <button
                                    key={item[0]}
                                    className={`branch-row ${branch === index ? 'selected' : ''}`}
                                    onClick={() => setBranch(index)}
                                >
                                    <span className="pin">⌖</span>
                                    <span>
                                        <b translate="no">{branchLabel(item[0], language)}</b>
                                        <small translate="no">{item[2].address[language]}</small>
                                    </span>
                                    <span>→</span>
                                </button>
                            ))}</div>

                            <div className="branch-info">
                                <span className="eyebrow">ИНФОРМАЦИЯ ОБ ОТДЕЛЕНИИ</span>
                                <h4 translate="no">{branchLabel(branchInfo[0], language)}</h4>
                                <p>{t('Адрес', language)}: <span translate="no">{branchInfo[2].address[language]}</span></p>
                                <p className="muted">{t(({ head: 'Головной офис', branch: 'Филиал', savings: 'Сберкасса', office: 'Точка' })[branchInfo[2].type], language)}</p>
                                {branchInfo[2].note && <p className="muted">{t(branchInfo[2].note, language)}</p>}
                                <p>Чтобы узнать актуальный график и контакты, обратитесь в банк.</p>
                                <a href={`https://www.openstreetmap.org/search?query=${encodeURIComponent('Кыргызстан, ' + t(city.name, 'ru') + ', ' + branchInfo[2].address.ru)}`} target="_blank" rel="noreferrer">
                                    {t('Открыть адрес на карте', language)} ↗
                                </a>
                                {onBranchMentorship && <button className="text-link" onClick={() => onBranchMentorship(branchInfo[0])}>{t('Наставничество филиала', language)} →</button>}
                                <a href="tel:+996312610610">+996 (312) 610 610</a>
                                <a href="https://www.demirbank.kg/ru/retail" target="_blank" rel="noreferrer">
                                    Проверить на сайте DemirBank ↗
                                </a>
                            </div>
                        </aside>
                    </div>

                    <small className="map-note">
                        Координаты городов указаны ориентировочно. Адреса отделений и график работы необходимо проверить на официальном сайте DemirBank.
                    </small>
                </>
            ) : (
                <>
                    <div className="employee-view-switch">
                        <button className={directoryMode === 'directory' ? 'selected' : ''} onClick={() => setDirectoryMode('directory')}>Справочник сотрудников</button>
                        <button className={directoryMode === 'organization' ? 'selected' : ''} onClick={() => setDirectoryMode('organization')}>Структура банка</button>
                    </div>
                    {directoryMode === 'directory' ? (
                        <EmployeeDirectory employees={employees} organization={org}
                            division={directoryDivision}
                            language={language} branchScope={branchScope}
                            setDivision={(value) => { setDirectoryDivision(value); setDirectoryDepartment(org[value]?.[0] || ''); setEmployeeQuery(''); }}
                            department={directoryDepartment}
                            setDepartment={(value) => { setDirectoryDepartment(value); setEmployeeQuery(''); }}
                            query={employeeQuery}
                            setQuery={setEmployeeQuery}
                            onOpen={setActiveEmployee}
                        />
                    ) : (
                        <>
                    <p className="muted panel-intro">
                        Выберите отдел, чтобы посмотреть информацию и сотрудников.
                    </p>
                    <div className="org-toolbar">
                        <span>Организационная структура</span>
                        <div>
                            <button onClick={() => setZoom(Math.max(0.8, zoom - 0.1))}>−</button>
                            <b>{Math.round(zoom * 100)}%</b>
                            <button onClick={() => setZoom(Math.min(1.2, zoom + 0.1))}>+</button>
                        </div>
                    </div>
                    <div className="org-scroll">
                        <div className="org-chart" style={{ transform: `scale(${zoom})` }}>
                            <button
                                className="org-root"
                                onClick={() => {
                                    setDivision(null);
                                    setDepartment(null);
                                    setExpandedDivisions(new Set(Object.keys(org)));
                                }}
                            >
                                <b>DemirBank</b>
                                <small>Главный уровень</small>
                            </button>
                            <div className="org-stem" />
                            <div className="org-divisions">
                                {Object.entries(org).map(([name, depts]) => (
                                    <div className="org-division" key={name}>
                                        <button
                                            className={`division-node ${division === name ? 'selected' : ''}`}
                                            aria-expanded={expandedDivisions.has(name)}
                                            onClick={() => {
                                                setExpandedDivisions(previous => {
                                                    const next = new Set(previous);
                                                    if (next.has(name)) next.delete(name);
                                                    else next.add(name);
                                                    return next;
                                                });
                                                setDivision(null);
                                                setDepartment(null);
                                            }}
                                        >
                                            <b>{name}</b>
                                            <small>{depts.length} подразделений</small>
                                        </button>
                                        {expandedDivisions.has(name) && (
                                            <div className="org-departments">
                                                {depts.map((item) => (
                                                    <button
                                                        className={`department-node ${division === name && department === item ? 'selected' : ''}`}
                                                        key={item}
                                                        onClick={() => { setDivision(name); setDepartment(item); }}
                                                    >
                                                        {item}<span>→</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                    {department && (
                        <article className="department-info">
                            <button className="department-info-close" aria-label="Закрыть" onClick={() => setDepartment(null)}>×</button>
                            <span className="eyebrow">{division} · {t('ПОДРАЗДЕЛЕНИЕ', language)}</span>
                            <h3>{department}</h3>
                            {descriptions[department] && <p>{descriptions[department]}</p>}
                            <button className="department-info-link" onClick={() => { setDirectoryDivision(division); setDirectoryDepartment(department); setEmployeeQuery(''); setDirectoryMode('directory'); }}>Смотреть сотрудников →</button>
                        </article>
                    )}
                        </>
                    )}
                    {activeEmployee && <EmployeeProfile employee={activeEmployee} language={language} onClose={() => setActiveEmployee(null)} />}

                </>
            )}
        </section></Localized>
    );
}

function EmployeeDirectory({ employees, organization, division, setDivision, department, setDepartment, query, setQuery, onOpen, language, branchScope }) {
    const divisionNames = Object.keys(organization);
    const departmentNames = organization[division] || [];
    const branchNames = [...new Set([...(branchScope ? [branchScope].filter(Boolean) : cities.flatMap(item => item.branches.map(branch => branch[0]))), ...employees.map(p => p.branch).filter(Boolean)])];
    const [branchFilter, setBranchFilter] = useState('');
    const [regionFilter, setRegionFilter] = useState('');
    const regionNames = [...new Set(employees.map((person) => person.region).filter(Boolean))];
    const records = employees.filter((person) => person.division === division && person.department === department);
    const head = records.find((person) => person.managerId === null);
    const members = head ? records.filter((person) => person.managerId === head.id) : records;
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const matches = (person) => !normalizedQuery || [person.firstName, person.lastName, person.position, person.department, person.division, person.responsibilities, ...person.contactTopics]
        .flatMap((value) => [value, t(value, language)])
        .join(' ').toLocaleLowerCase().includes(normalizedQuery);
    const filteredMembers = members.filter((person) => matches(person) && (!branchFilter || person.branch === branchFilter) && (!regionFilter || person.region === regionFilter));
    const hasDirectory = records.length > 0;

    return <Localized language={language}><div className="employee-directory">
        <div className="directory-controls">
            <label>Подразделение
                <select value={division} onChange={(event) => setDivision(event.target.value)}>
                    {divisionNames.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
            </label>
            <label>Отдел
                <select value={department} onChange={(event) => setDepartment(event.target.value)}>
                    {departmentNames.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
            </label>
            <label>Филиал
                <select value={branchFilter} onChange={(event) => setBranchFilter(event.target.value)}>
                    <option value="">Все филиалы</option>
                    {branchNames.map((name) => <option key={name} value={name}>{branchLabel(name, language)}</option>)}
                </select>
            </label>
            {regionNames.length > 0 && <label>Регион
                <select value={regionFilter} onChange={(event) => setRegionFilter(event.target.value)}>
                    <option value="">Все регионы</option>
                    {regionNames.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
            </label>}
            <label className="directory-search">Поиск сотрудника или темы
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Например: адаптация, отпуск" />
            </label>
        </div>
        {!hasDirectory ? <div className="directory-empty"><b>Сотрудники пока не указаны</b></div> : <>
            <div className="employee-hierarchy">
                {head && <><div className="department-head-label">Руководитель отдела</div>
                <EmployeeCard employee={head} featured language={language} onOpen={onOpen} />
                <div className="hierarchy-connector" aria-hidden="true"><span /></div></>}
                <div className="team-heading"><b>Команда · {department}</b><span>{filteredMembers.length} из {members.length} сотрудников</span></div>
                {filteredMembers.length ? <div className="employee-card-grid">{filteredMembers.map((person) => <EmployeeCard key={person.id} employee={person} language={language} onOpen={onOpen} />)}</div> : <div className="directory-empty compact"><b>Совпадений не найдено</b><span>{branchFilter ? 'Для этого филиала ещё нет записей сотрудников.' : 'Попробуйте другое имя, должность или тему обращения.'}</span></div>}
            </div>
        </>}
    </div></Localized>;
}

function EmployeeCard({ employee, featured = false, onOpen, language }) {
    const initials = `${t(employee.firstName, language)?.[0] || ''}${t(employee.lastName, language)?.[0] || ''}`;
    return <Localized language={language}><button className={`employee-card ${featured ? 'featured' : ''}`} onClick={() => onOpen(employee)}>
        <div className="employee-card-top">
            <span className="employee-avatar">{employee.avatar ? <img src={employee.avatar} alt="" /> : initials}</span>
            {employee.isPlaceholder && <span className="employee-placeholder-tag">Пример</span>}
        </div>
        <b className="employee-name">{employee.firstName} {employee.lastName}</b>
        <span className="employee-position">{employee.position}</span>
        <span className="employee-team-label">{employee.division} · {employee.department}</span>
        <span className="employee-team-label">Филиал: {employee.branch || 'Не указан'}</span>
        {employee.region && <span className="employee-team-label">Регион: {employee.region}</span>}
        <span className="employee-badges"><i>{t(employee.systemRole || 'employee', language)}</i><i>{t(employee.mentorshipStatus || 'not-assigned', language)}</i></span>
        <span className="employee-responsibility">{employee.responsibilities}</span>
        <span className="contact-topics-label">С чем можно обратиться</span>
        <span className="contact-topic-chips">{employee.contactTopics.slice(0, 3).map((topic) => <i key={topic}>{topic}</i>)}</span>
        <span className="employee-open-link">Профиль <span>↗</span></span>
    </button></Localized>;
}

function EmployeeProfile({ employee, onClose, language }) {
    const initials = `${t(employee.firstName, language)?.[0] || ''}${t(employee.lastName, language)?.[0] || ''}`;
    return <Localized language={language}><div className="employee-modal-backdrop" onClick={onClose} role="presentation">
        <section className="employee-profile-modal" role="dialog" aria-modal="true" aria-labelledby="employee-profile-name" onClick={(event) => event.stopPropagation()}>
            <button className="employee-modal-close" onClick={onClose} aria-label="Закрыть профиль">×</button>
            <div className="employee-profile-heading"><span className="employee-avatar large">{employee.avatar ? <img src={employee.avatar} alt="" /> : initials}</span><div>{employee.isPlaceholder && <span className="employee-placeholder-tag">Пример</span>}<h3 id="employee-profile-name">{employee.firstName} {employee.lastName}</h3><b>{employee.position}</b><span>{employee.division} · {employee.department}</span></div></div>
            <div className="employee-profile-section"><b>Филиал</b><p>{employee.branch || 'Не указан'}</p></div>
            {employee.region && <div className="employee-profile-section"><b>Регион</b><p>{employee.region}</p></div>}
            <div className="employee-profile-section"><b>Системная роль</b><p>{employee.systemRole || 'employee'}</p></div>
            <div className="employee-profile-section"><b>Статус наставничества</b><p>{employee.mentorshipStatus || 'not-assigned'}</p></div>
            <div className="employee-profile-section"><b>Обязанности</b><p>{employee.responsibilities}</p></div>
            <div className="employee-profile-section"><b>С чем можно обратиться</b><ul>{employee.contactTopics.map((topic) => <li key={topic}>{topic}</li>)}</ul></div>
            <div className="employee-profile-section"><b>Контактная информация</b><p>{employee.contactInformation || 'Контактные данные не предоставлены.'}</p></div>
        </section>
    </div></Localized>;
}

export function CourseCatalog({ completed, language = 'ru', onOpen }) {
    const total = learning.length;
    const completedCount = learning.filter((_, index) => completed.includes(index)).length;
    const remaining = Math.max(0, total - completedCount);
    const percent = total ? Math.round((completedCount / total) * 100) : 0;

    return <Localized language={language}><div className="content-stack">
        <section className="panel">
                <div className="section-head">
                <div><span className="eyebrow">ОБУЧЕНИЕ · 4 МОДУЛЯ</span><h2>Тренинги и тесты</h2></div>
            </div>
            <p className="muted panel-intro">Откройте модуль, чтобы изучить материалы и пройти стоп-тест.</p>
            <section className="course-progress" aria-label={t('Прогресс обучения', language)}>
                <div className="course-progress-heading">
                    <span>{t('Прогресс обучения', language)}</span>
                    <strong>{percent}%</strong>
                </div>
                <p className="course-progress-summary">
                    {t('Общий прогресс', language)}: {completedCount} {t('из', language)} {total} {t('тем завершено', language)}
                </p>
                <div className="progress" role="progressbar" aria-label={t('Общий прогресс', language)} aria-valuemin="0" aria-valuemax="100" aria-valuenow={percent}>
                    <i style={{ width: `${percent}%` }} />
                </div>
                <p className="course-progress-remaining">
                    {t('Осталось пройти', language)}: <b>{remaining} {t(remaining === 1 ? 'тему' : remaining >= 2 && remaining <= 4 ? 'темы' : 'тем', language)}</b>
                </p>
            </section>
            <div className="module-list">{learning.map(([name], i) => {
                const locked = i > 0 && !completed.includes(i - 1);
                const done = completed.includes(i);
                return <article className="module-card" key={name}>
                    <button className="module-heading" disabled={locked} onClick={() => onOpen(i)}>
                        <span className={`module-number ${done ? 'done' : ''}`}>{done ? '✓' : locked ? '⌑' : `0${i + 1}`}</span>
                        <span className="module-title"><b>{name}</b><small>Декабрь · 15 минут</small></span>
                        <span className={`status ${done ? 'complete' : ''}`}>{done ? 'Пройдено' : locked ? 'Закрыто' : 'Доступно'}</span>
                        <span className="chevron">→</span>
                    </button>
                </article>;
            })}</div>
        </section>
    </div></Localized>;
}
export function CourseDetail({ index, completed, progress, setProgress, onBack, onFinish, onAssessment, initialActivity, language = 'ru' }) {
    const [format, setFormat] = useState(initialActivity === 'practice' ? 'cbs' : 'video');
    const testRef = useRef(null);
    useEffect(() => {
        if (initialActivity === 'test') testRef.current?.scrollIntoView({ block: 'start' });
    }, [initialActivity]);
    const [playing, setPlaying] = useState(false);
    const [practice, setPractice] = useState(false);
    const [answer, setAnswer] = useState(null);
    const [name, lesson] = learning[index];
    const done = completed.includes(index);
    const correct = [0, 1, 0, 1][index];
    const finished = ['video', 'theory', 'cbs'].every(f => progress.includes(f));
    const depositProgressCount = ['video', 'cards', 'theory', 'cbs'].filter(item => progress.includes(item)).length;
    const mark = f => { if (!progress.includes(f))
        setProgress([...progress, f]); };
    if (index === 0) return <Localized language={language}><div className="content-stack">
        <button className="back-link" onClick={onBack}>← Все модули</button>
        <section className="panel">
            <div className="section-head"><div><span className="eyebrow"><span>МОДУЛЬ</span> 0{index + 1}<span> · {t('ПЛАН ОБУЧЕНИЯ', language)}</span></span><h2>{name}</h2></div><span className={`status ${done ? 'complete' : ''}`}>{done ? 'Пройдено' : 'В процессе'}</span></div>
            <p className="muted panel-intro">{lesson}</p>
            <div className="lesson-progress"><span>{t('Этапы до итогового экзамена', language)}</span><b>{depositProgressCount} / 4 {t('этапа', language)}</b><div className="progress"><i style={{ width: `${depositProgressCount / 4 * 100}%` }}/></div></div>
            <DepositExpertTraining initialActivity={initialActivity} progress={progress} mark={mark} language={language} onFinish={onFinish} onAssessment={onAssessment} done={done} />
        </section>
    </div></Localized>;
    return <Localized language={language}><div className="content-stack"><button className="back-link" onClick={onBack}>← Все модули</button><section className="panel"><div className="section-head"><div><span className="eyebrow"><span>МОДУЛЬ</span> 0{index + 1}<span> · {t('ПЛАН ОБУЧЕНИЯ', language)}</span></span><h2>{name}</h2></div><span className={`status ${done ? 'complete' : ''}`}>{done ? 'Пройдено' : 'В процессе'}</span></div><p className="muted panel-intro">{lesson}</p><div className="objective-list"><b>Цели обучения</b><span>✓ Понимать основные этапы процесса</span><span>✓ Применять знания в ситуации с клиентом</span><span>✓ Отрабатывать процесс в учебной симуляции CBS</span></div><div className="lesson-progress"><span>Материалы пройдены</span><b>{progress.length} / 3 {t('этапа', language)}</b><div className="progress"><i style={{ width: `${progress.length / 3 * 100}%` }}/></div></div><div className="format-tabs">{[['video', '▶', 'Видео'], ['theory', '▤', 'Теория'], ['cbs', '⌘', 'Практика CBS']].map(([id, icon, label]) => <button key={id} className={format === id ? 'selected' : ''} onClick={() => setFormat(id)}>{icon} {label} {progress.includes(id) && '✓'}</button>)}</div>
    {format === 'video' && <div className="learning-pane"><div className={`demo-video ${playing ? 'is-playing' : ''}`}><span>▶</span><b>{playing ? 'Воспроизводится демо-урок' : 'Демо-видеоурок'}</b><button onClick={() => setPlaying(!playing)}>{playing ? 'Пауза' : 'Воспроизвести демо'}</button><i /></div><p>{lesson}</p><button className="primary-btn" onClick={() => mark('video')}>{progress.includes('video') ? 'Видеоурок завершён ✓' : 'Отметить видеоурок пройденным'}</button></div>}
    {format === 'theory' && <div className="learning-pane"><span className="eyebrow">ИНСТРУКЦИЯ · ПОШАГОВО</span><h3>{name}</h3><p>{lesson}</p><ol><li>Уточните запрос и контекст клиента.</li><li>Проверьте информацию и утверждённый порядок действий.</li><li>Объясните следующий шаг и зафиксируйте обращение при необходимости.</li></ol><div className="example-box"><b>Пример</b><p>Если клиент спрашивает об услуге, сначала уточните его потребность.</p></div><button className="primary-btn" onClick={() => mark('theory')}>{progress.includes('theory') ? 'Теория завершена ✓' : 'Отметить теорию пройденной'}</button></div>}
    {format === 'cbs' && <div className="learning-pane"><div className="section-head"><div><span className="eyebrow">ПРАКТИЧЕСКОЕ ЗАДАНИЕ</span><h3>Практика в симуляции CBS</h3></div><span className="demo-warning">ДЕМО · НЕТ ПОДКЛЮЧЕНИЯ</span></div><div className="sim-window" key={language}><div><b>DEMO CBS</b><span>Учебная среда</span></div><label>Операция<select><option>Запрос клиента</option><option>Запрос информации о продукте</option></select></label><label>Обращение<input defaultValue="Клиент спрашивает о продукте"/></label><label>Действие<input defaultValue="Уточнить потребность клиента"/></label><button className="primary-btn" onClick={() => setPractice(true)}>{practice ? 'Шаг симуляции завершён ✓' : 'Выполнить шаг симуляции'}</button>{practice && <small>Шаг выполнен в демо-режиме. Данные не отправлены в CBS.</small>}</div><button className="primary-btn" onClick={() => mark('cbs')}>{progress.includes('cbs') ? 'Практика CBS завершена ✓' : 'Отметить практику пройденной'}</button></div>}
    <div className="lesson-next"><button className="outline-btn" onClick={() => { const order = ["video", "theory", "cbs"]; mark(format); setFormat(order[Math.min(order.indexOf(format) + 1, 2)]); }}>{format === "cbs" ? "Перейти к стоп-тесту →" : "Следующий урок →"}</button></div>
    <div className="stop-test" ref={testRef}><b>Стоп-тест</b><small>{finished ? 'Материалы пройдены. Ответьте на вопрос, чтобы завершить модуль.' : 'Изучите видео, теорию и практику CBS, чтобы открыть этот тест.'}</small><p>{['Что нужно сделать в первую очередь?', 'Клиент жалуется. Каков ваш первый шаг?', 'Коллега просит пароль. Как следует поступить?', 'Когда нужно зафиксировать обращение клиента?'][index]}</p><div className="answer-row">{[['Уточнить потребность', 'Оформить карту'], ['Выслушать и уточнить', 'Спорить'], ['Отказать в передаче пароля', 'Передать безопасно'], ['Сразу', 'В конце месяца']][index].map((a, i) => <button key={a} disabled={!finished || done} className="answer-btn" onClick={() => { setAnswer(i); onAssessment?.(i === correct ? 100 : 0, i === correct); if (i === correct)
        onFinish(); }}>{a}<span>{answer === i && i === correct ? '✓' : '→'}</span></button>)}</div>{answer !== null && answer !== correct && <small className="error-note">Повторите попытку после изучения материалов.</small>}{done && <span className="success-note">✓ Тест пройден. Модуль завершён.</span>}</div>
  </section></div></Localized>;
}
export function StorePlus({ points, onNotify, product, setProduct, cart, setCart, onCheckout, session, language = 'ru' }) {
    const items = storeProductTuples(session, localStorage);
    const add = p => { setCart([...cart, p]); setProduct(null); onNotify(`${p[0]} добавлено в демо-заказ`); };
    return <Localized language={language}><section className="panel"><div className="section-head"><div><span className="eyebrow">КОРПОРАТИВНАЯ КУЛЬТУРА</span><h2>DemirStore</h2></div><span className="pill">✦ {points} {t('бонусов', language)} · {t('В заказе:', language)} {cart.length}</span></div><p className="muted panel-intro">Обменивайте бонусы за обучение на корпоративные подарки.</p>{cart.length > 0 && <div className="store-cart">
      <b>{t('Демо-заказ', language)} · {cart.reduce((sum, item) => sum + item[1], 0)} {t('бонусов', language)}</b>
      {cart.map((item, index) => <div key={index}><span>{t(item[0], language)}</span>
        <button className="text-link" onClick={() => setCart(cart.filter((_, i) => i !== index))}>{t('Удалить', language)}</button></div>)}
      <button className="primary-btn" onClick={onCheckout}>{t('Подтвердить демо-заказ', language)}</button>
    </div>}
    <div className="product-grid">{items.map(p => <article className="product-card" key={p[0]}><ProductArt type={p[2]}/><b>{p[0]}</b><span>{p[3]}</span><strong>{p[1]} {t('бонусов', language)}</strong><div className="product-actions"><button className="outline-btn" onClick={() => setProduct(p)}>Подробнее</button><button className="primary-btn" onClick={() => add(p)}>Заказать</button></div></article>)}</div>{product && <div className="modal-backdrop" onClick={() => setProduct(null)}><div className="product-modal" onClick={e => e.stopPropagation()}><button className="detail-close" onClick={() => setProduct(null)}>×</button><ProductArt type={product[2]}/><span className="eyebrow">КОРПОРАТИВНАЯ КОЛЛЕКЦИЯ</span><h3>{product[0]}</h3><p>{product[3]}</p><b>{product[1]} {t('бонусов', language)}</b><button className="primary-btn" onClick={() => add(product)}>Добавить в демо-заказ</button></div></div>}</section></Localized>;
}
function ProductArt({ type }) { const paths = { jacket: 'M41 16 26 25 12 48l16 8 8-12-2 40h52l-2-40 8 12 16-8L94 25l-15-9-10 10H51z', mug: 'M29 22h53v57a8 8 0 0 1-8 8H37a8 8 0 0 1-8-8z M82 34h8a13 13 0 0 1 0 26h-8', book: 'M27 16h54l12 12v64H27z M81 16v15h12 M40 48h39 M40 60h39 M40 72h29' }; return <div className={`product-art ${type}`}><svg viewBox="0 0 120 100" aria-hidden="true"><path d={paths[type]} fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/></svg></div>; }
