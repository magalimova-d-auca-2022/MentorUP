import React, { useEffect, useRef, useState } from 'react';
import {
    depositCalculations,
    depositDetails,
    depositFinalExam,
    depositFlashcards,
    depositLearningQuiz,
    depositProducts,
    depositScenarios,
    depositTranscript,
} from '../data/depositTraining.js';
import { Localized, translateText as t } from '../i18n.jsx';
import './deposit-expert-training.css';

const sections = [
    ['route', 'Маршрут'],
    ['learn', 'Материал'],
    ['cards', 'Карточки'],
    ['calc', 'Расчёты'],
    ['sim', 'Симулятор'],
    ['exam', 'Итоговый экзамен'],
];

function ActivityQuiz({ title, questions, pass = 0, language, onPass, onResult }) {
    const [questionIndex, setQuestionIndex] = useState(0);
    const [correctCount, setCorrectCount] = useState(0);
    const [selected, setSelected] = useState(null);
    const [result, setResult] = useState(null);
    const question = questions[questionIndex];

    function choose(optionIndex) {
        if (selected !== null) return;
        const isCorrect = optionIndex === question.a;
        setSelected(optionIndex);
        setCorrectCount(count => count + (isCorrect ? 1 : 0));
    }

    function nextQuestion() {
        const updatedCorrect = correctCount;
        if (questionIndex + 1 < questions.length) {
            setQuestionIndex(index => index + 1);
            setSelected(null);
            return;
        }
        const percent = Math.round(updatedCorrect / questions.length * 100);
        setResult({ correct: updatedCorrect, percent });
        onResult?.(percent, percent >= pass);
        if (percent >= pass) onPass?.();
    }

    function restart() {
        setQuestionIndex(0);
        setCorrectCount(0);
        setSelected(null);
        setResult(null);
    }

    return <Localized language={language}><div className="deposit-activity-card">
        <div className="deposit-activity-heading"><h4>{title}</h4>{pass > 0 && <span className="pill">{t('Зачёт от', language)} {pass}%</span>}</div>
        {result ? <div className="deposit-quiz-result">
            <strong>{t('Результат', language)}: {result.correct} {t('из', language)} {questions.length} · {result.percent}%</strong>
            <p>{result.percent >= pass ? t('Зачтено!', language) : <>{t('Нужно минимум', language)} {pass}%.</>}</p>
            <button className="outline-btn" onClick={restart}>{t('Пройти ещё раз', language)}</button>
        </div> : <>
            <small>{t('Вопрос', language)} {questionIndex + 1} {t('из', language)} {questions.length}</small>
            <p className="deposit-quiz-question">{question.q}</p>
            <div className="deposit-quiz-options">{question.o.map((option, index) => {
                const isAnswer = selected !== null && index === question.a;
                const isWrong = selected === index && selected !== question.a;
                return <button key={option} className={`${isAnswer ? 'is-correct' : ''} ${isWrong ? 'is-wrong' : ''}`} disabled={selected !== null} onClick={() => choose(index)}>{option}</button>;
            })}</div>
            {selected !== null && <div className="deposit-feedback">
                <p>{selected === question.a ? t('Верно.', language) : t('Неверно.', language)} {question.e}</p>
                <button className="primary-btn" onClick={nextQuestion}>{questionIndex + 1 === questions.length ? t('Показать результат', language) : t('Дальше', language)} <span>→</span></button>
            </div>}
        </>}
    </div></Localized>;
}

export function DepositExpertTraining({ progress, mark, initialActivity, language = 'ru', onFinish, onAssessment, done }) {
    const [section, setSection] = useState(() => initialActivity === 'practice' ? 'sim' :
        initialActivity === 'learning' ? 'learn' : initialActivity === 'test' && ['video', 'cards', 'theory', 'cbs'].every(item => progress.includes(item)) ? 'exam' : 'route');
    const [timecode, setTimecode] = useState(null);
    const [transcriptOpen, setTranscriptOpen] = useState(false);
    const [cardIndex, setCardIndex] = useState(0);
    const [flipped, setFlipped] = useState(false);
    const [knownCards, setKnownCards] = useState([]);
    const [calcIndex, setCalcIndex] = useState(0);
    const [calcAnswer, setCalcAnswer] = useState('');
    const [calcFeedback, setCalcFeedback] = useState(null);
    const [calcCorrect, setCalcCorrect] = useState(0);
    const [calcDone, setCalcDone] = useState(false);
    const [scenarioIndex, setScenarioIndex] = useState(0);
    const [scenarioScores, setScenarioScores] = useState([0, 0, 0]);
    const [scenarioLog, setScenarioLog] = useState([]);
    const [scenarioDone, setScenarioDone] = useState(false);

    const currentCalculation = depositCalculations[calcIndex];
    const expectedInterest = currentCalculation
        ? currentCalculation.amount * currentCalculation.rate / 100 * currentCalculation.months / 12
        : 0;
    const activeScenario = depositScenarios[scenarioIndex];
    const scorePercent = Math.round(scenarioScores.reduce((sum, score) => sum + score, 0) / (depositScenarios.length * 2 * 3) * 100);
    const requiredProgress = ['video', 'cards', 'theory', 'cbs'];
    const completedRequired = requiredProgress.filter(item => progress.includes(item)).length;
    const materialsReady = completedRequired === requiredProgress.length;
    const previousMaterialsReady = useRef(materialsReady);
    const routeEntries = [
        { id: 'learn', title: 'Изучение материала', description: 'Видеоурок и презентация об условиях депозитов', completed: progress.includes('video') },
        { id: 'cards', title: 'Карточки', description: 'Основные термины и определения', completed: progress.includes('cards') },
        { id: 'calc', title: 'Расчётная задача', description: 'Расчёт процентов по депозиту', completed: progress.includes('theory') },
        { id: 'sim', title: 'Симуляция клиента', description: 'Виртуальная консультация по депозиту', completed: progress.includes('cbs') },
        { id: 'exam', title: 'Итоговый экзамен', description: 'Зачёт от 70%', completed: done, locked: !materialsReady },
    ];
    const missions = [
        ['learn', 'video', 'Изучи обучающий материал'],
        ['cards', 'cards', 'Выучи все карточки'],
        ['calc', 'theory', 'Реши одну практическую задачу'],
        ['sim', 'cbs', 'Пройди симулятор консультации'],
    ];
    useEffect(() => {
        if (materialsReady && !done && (!initialActivity || initialActivity === 'test' || !previousMaterialsReady.current)) setSection('exam');
        previousMaterialsReady.current = materialsReady;
    }, [materialsReady, done, initialActivity]);
    const sectionIndex = sections.findIndex(([id]) => id === section);
    const previousSection = sections[sectionIndex - 1];
    const nextSection = sections[sectionIndex + 1];
    const nextSectionLocked = nextSection?.[0] === 'exam' && !materialsReady;

    function advanceAfter(requiredKey) {
        const finished = new Set([...progress, requiredKey]);
        const next = [
            ['video', 'learn'],
            ['cards', 'cards'],
            ['theory', 'calc'],
            ['cbs', 'sim'],
        ].find(([key]) => !finished.has(key));
        setSection(next ? next[1] : 'exam');
    }

    function chooseCard(direction) {
        setCardIndex(index => (index + direction + depositFlashcards.length) % depositFlashcards.length);
        setFlipped(false);
    }

    function markCardKnown() {
        const next = knownCards.includes(cardIndex) ? knownCards : [...knownCards, cardIndex];
        setKnownCards(next);
        if (next.length === depositFlashcards.length) {
            mark('cards');
            advanceAfter('cards');
        }
        if (cardIndex < depositFlashcards.length - 1) chooseCard(1);
    }

    function checkCalculation() {
        const isCorrect = Math.abs(Number(calcAnswer) - expectedInterest) < 1;
        const nextCorrect = calcCorrect + (isCorrect ? 1 : 0);
        setCalcCorrect(nextCorrect);
        setCalcFeedback({ isCorrect, expected: expectedInterest });
    }

    function nextCalculation() {
        if (calcIndex + 1 < depositCalculations.length) {
            setCalcIndex(index => index + 1);
            setCalcAnswer('');
            setCalcFeedback(null);
        } else {
            setCalcDone(true);
            if (calcCorrect >= 2) {
                mark('theory');
                advanceAfter('theory');
            }
        }
    }

    function answerScenario(response) {
        const points = response[1];
        setScenarioScores(scores => scores.map((score, index) => score + points[index]));
        setScenarioLog(log => [...log, points[0]]);
        if (scenarioIndex + 1 === depositScenarios.length) {
            setScenarioDone(true);
            mark('cbs');
            advanceAfter('cbs');
        } else {
            setScenarioIndex(index => index + 1);
        }
    }

    return <Localized language={language}><div className="deposit-training">
        <div className="deposit-training-heading">
            <div><span className="eyebrow">{t('ОБУЧЕНИЕ ПО ДЕПОЗИТНЫМ ПРОДУКТАМ', language)}</span><p>{t('Изучите условия вкладов, потренируйтесь рассчитывать доход и проведите консультацию.', language)}</p></div>
        </div>
        <div className="deposit-training-tabs" role="tablist" aria-label={t('Разделы обучения', language)}>
            {sections.filter(([id]) => id !== 'exam' || materialsReady).map(([id, label]) => <button key={id} role="tab" aria-selected={section === id} className={section === id ? 'selected' : ''} onClick={() => setSection(id)}>{t(label, language)}{((id === 'learn' && progress.includes('video')) || (id === 'cards' && progress.includes('cards')) || (id === 'calc' && progress.includes('theory')) || (id === 'sim' && progress.includes('cbs')) || (id === 'exam' && done)) && <span aria-label={t('Завершено', language)}> ✓</span>}</button>)}
        </div>

        {section === 'route' && <div className="deposit-section-content">
            <article className="deposit-content-card">
                <h3>{t('Учебный маршрут: Deposit Expert', language)}</h3>
                <p>{t('Обучение по депозитным продуктам', language)}</p>
                <div className="deposit-route-list">{routeEntries.map((entry, index) => <button className="deposit-route-step" key={entry.id} disabled={entry.locked} onClick={() => setSection(entry.id)}>
                    <span className={`deposit-route-number ${entry.completed ? 'completed' : ''}`}>{entry.completed ? '✓' : entry.locked ? '⌑' : index + 1}</span>
                    <span className="deposit-route-copy"><b>{t(entry.title, language)}</b><small>{t(entry.description, language)}</small></span>
                    <span className={`deposit-route-status ${entry.completed ? 'completed' : ''}`}>{entry.completed ? t('Пройдено', language) : entry.locked ? t('Откроется после обязательных этапов', language) : t('Открыть', language)}</span>
                </button>)}</div>
            </article>
            <article className="deposit-content-card">
                <h3>{t('Мини-квест: миссии вместо списка курсов', language)}</h3>
                <div className="deposit-mission-list">{missions.map(([target, progressKey, label]) => <button key={progressKey} onClick={() => setSection(target)}><span>{progress.includes(progressKey) ? '✅' : '⬜'}</span>{t(label, language)}<span className="deposit-mission-arrow">↗</span></button>)}</div>
                <p className="muted">{completedRequired} / {requiredProgress.length} {t('обязательных этапа завершено', language)}</p>
            </article>
        </div>}

        {section === 'learn' && <div className="deposit-section-content">
            <div className="deposit-video-card">
                <div className="deposit-video-placeholder"><span aria-hidden="true">▶</span><div><b>{t('Видеоурок: депозиты DemirBank', language)}</b><small>{t('Откройте полный текст урока во вкладке «Транскрипт».', language)}</small></div></div>
                <div className="deposit-video-controls">
                    <div className="deposit-timecodes">{depositTranscript.map(({ time }) => <button key={time} className={timecode === time ? 'selected' : ''} onClick={() => { setTimecode(time); setTranscriptOpen(true); }}>{time}</button>)}</div>
                    <button className="deposit-transcript-toggle" aria-expanded={transcriptOpen} onClick={() => setTranscriptOpen(open => !open)}><span aria-hidden="true">▤</span>{t('Транскрипт', language)}</button>
                </div>
                {transcriptOpen && <article className="deposit-transcript"><h3>{t('Полный текст видеоурока', language)}</h3>{depositTranscript.map(({ title, time, text }) => <section className={timecode === time ? 'selected' : ''} key={time}><button onClick={() => setTimecode(time)}><span>{time}</span><b>{t(title, language)}</b></button><p>{text}</p></section>)}</article>}
            </div>

            <article className="deposit-content-card">
                <h3>{t('Основные виды депозитов', language)}</h3>
                <p>{t('DemirBank (ЗАО «ДКИБ»): вклады физлиц в национальной и иностранной валюте. Все вклады застрахованы Агентством по защите депозитов КР.', language)}</p>
                <div className="deposit-table-wrap"><table className="deposit-product-table"><thead><tr>{['Депозит', 'Срок', 'Ставка в сомах', 'Мин. сумма', 'Особенности'].map(label => <th key={label}>{t(label, language)}</th>)}</tr></thead><tbody>{depositProducts.map(product => <tr key={product.name}><th scope="row">{product.name}</th><td>{product.term}</td><td>{product.rate}</td><td>{product.minimum}</td><td>{product.features}</td></tr>)}</tbody></table></div>
                <small>{t('Указаны максимальные ставки. Актуальные условия уточняйте в банке.', language)}</small>
            </article>

            <article className="deposit-content-card">
                <h3>{t('Ключевые условия', language)}</h3>
                <ul className="deposit-key-points">
                    <li><b>{t('Выплата процентов:', language)}</b> {t('При выплате в конце срока ставка обычно на 0,5% выше. В интернет-банке «Стандарт» — только с выплатой в конце срока; ежемесячная — в филиале.', language)}</li>
                    <li><b>{t('Валютные вклады:', language)}</b> {t('Ставки ниже сомовых (ориентировочно до 3,5% в USD на длинные сроки); свыше $100 000 — индивидуальные тарифы.', language)}</li>
                    <li><b>{t('Пополнение и расторжение:', language)}</b> {t('По «Стандарту» и «Card+» пополнение и частичное снятие, как правило, не предусмотрены. При досрочном закрытии — ставка до востребования (0%).', language)}</li>
                    <li><b>{t('Налоги и гарантии:', language)}</b> {t('Доход по вкладам физлиц в КР не облагается подоходным налогом.', language)}</li>
                </ul>
            </article>

            <article className="deposit-content-card">
                <h3>{t('Краткая сводка', language)}</h3>
                <div className="deposit-summary-grid">
                    {[
                        ['до 15%', 'онлайн-депозит, до 36 мес.'],
                        ['до 13,5%', '«Стандарт», от 2 500 сом'],
                        ['до 11,5%', '«Card+», от 5 000 сом'],
                        ['0%', 'до востребования, без ограничений'],
                    ].map(([rate, caption]) => <div key={caption}><b>{rate}</b><span>{caption}</span></div>)}
                </div>
                <ul className="deposit-key-points">
                    <li>{t('Все вклады застрахованы Агентством по защите депозитов КР.', language)}</li>
                    <li>{t('Выплата в конце срока даёт ставку обычно на 0,5% выше, чем ежемесячная.', language)}</li>
                    <li>{t('Досрочное закрытие: проценты по ставке до востребования (0%).', language)}</li>
                    <li>{t('Доход по вкладам физлиц не облагается подоходным налогом.', language)}</li>
                </ul>
            </article>

            <article className="deposit-content-card">
                <h3>{t('Полная информация', language)}</h3>
                <div className="deposit-details-list">{depositDetails.map(([title, description]) => <details key={title}><summary>{title}</summary><p>{description}</p></details>)}
                    <details open><summary>{t('Памятка консультанту: что сказать клиенту', language)}</summary>
                        <ul><li>{t('Уточнить цель, сумму, срок и валюту.', language)}</li><li>{t('Спросить, нужно ли пополнять или снимать деньги, и как получать проценты.', language)}</li><li>{t('Предложить подходящий вклад и показать расчёт дохода.', language)}</li><li>{t('Предупредить о досрочном закрытии и отсутствии пополнения по срочным вкладам.', language)}</li><li>{t('Сказать, что вклады застрахованы, и не обещать ставку выше тарифа.', language)}</li></ul>
                    </details>
                </div>
            </article>

            <ActivityQuiz title={t('Проверьте знания по материалу', language)} questions={depositLearningQuiz} pass={75} language={language} />
            <button className="primary-btn" disabled={progress.includes('video')} onClick={() => { mark('video'); advanceAfter('video'); }}>{progress.includes('video') ? t('Материал изучен ✓', language) : t('Отметить материал изученным', language)} <span>→</span></button>
        </div>}

        {section === 'cards' && <div className="deposit-section-content">
            <div className="deposit-activity-heading"><div><h3>{t('Карточки терминов', language)}</h3><p>{t('Нажмите на карточку, чтобы увидеть определение.', language)}</p></div><span className="pill">{t('Изучено карточек', language)}: {knownCards.length} / {depositFlashcards.length}</span></div>
            <button className={`deposit-flashcard ${flipped ? 'flipped' : ''}`} onClick={() => setFlipped(value => !value)}>
                <small>{flipped ? t('Определение', language) : t('Термин', language)} · {cardIndex + 1} / {depositFlashcards.length}</small>
                <strong>{flipped ? depositFlashcards[cardIndex][1] : depositFlashcards[cardIndex][0]}</strong>
                <span>{t('Нажмите, чтобы перевернуть карточку', language)}</span>
            </button>
            <div className="deposit-card-controls"><button className="outline-btn" onClick={() => chooseCard(-1)}>{t('Назад', language)}</button><button className="primary-btn" onClick={markCardKnown}>{t('Знаю', language)} ✓</button><button className="outline-btn" onClick={() => chooseCard(1)}>{t('Дальше', language)} →</button></div>
            <p className="muted">{t('По завершении набора можно пройти расчётные задачи и симулятор.', language)}</p>
        </div>}

        {section === 'calc' && <div className="deposit-section-content">
            <div className="deposit-activity-heading"><div><h3>{t('Расчёт процентов по депозиту', language)}</h3><p>{t('Рассчитайте простой процентный доход без капитализации.', language)}</p></div>{!calcDone && <span className="pill">{t('Задача', language)} {calcIndex + 1} / {depositCalculations.length}</span>}</div>
            {calcDone ? <div className="deposit-content-card"><h3>{t('Результат', language)}: {calcCorrect} {t('из', language)} {depositCalculations.length}</h3><p>{calcCorrect >= 2 ? t('Расчётная практика пройдена.', language) : t('Нужно правильно решить не менее двух задач. Попробуйте ещё раз.', language)}</p><button className="outline-btn" onClick={() => { setCalcIndex(0); setCalcAnswer(''); setCalcFeedback(null); setCalcCorrect(0); setCalcDone(false); }}>{t('Пройти ещё раз', language)}</button></div> : <div className="deposit-content-card">
                <p className="deposit-calc-question">{t('Клиент вносит', language)} <b>{currentCalculation.amount.toLocaleString(language === 'en' ? 'en-US' : 'ru-RU')} {t('сом', language)}</b> {t('на', language)} <b>{currentCalculation.months} {t('мес.', language)}</b> {t('под', language)} <b>{currentCalculation.rate}%</b> {t('годовых. Сколько процентов он получит (без капитализации)?', language)}</p>
                <form className="deposit-calc-form" onSubmit={event => { event.preventDefault(); if (calcFeedback === null) checkCalculation(); }}><label htmlFor="deposit-calc-answer">{t('Сумма в сомах', language)}</label><input id="deposit-calc-answer" type="number" min="0" inputMode="numeric" value={calcAnswer} onChange={event => { setCalcAnswer(event.target.value); setCalcFeedback(null); }} placeholder={t('Введите ответ', language)} /><button className="primary-btn">{t('Проверить', language)} <span>→</span></button></form>
                <small>{t('Подсказка: сумма × ставка × месяцы / 12', language)}</small>
                {calcFeedback && <div className={`deposit-feedback ${calcFeedback.isCorrect ? 'is-correct' : 'is-wrong'}`}><p>{calcFeedback.isCorrect ? t('Верно!', language) : t('Неверно.', language)} {t('Ответ:', language)} {calcFeedback.expected.toLocaleString(language === 'en' ? 'en-US' : 'ru-RU')} {t('сом.', language)}</p><button className="outline-btn" onClick={nextCalculation}>{calcIndex + 1 === depositCalculations.length ? t('Завершить расчёты', language) : t('Следующая задача', language)} →</button></div>}
            </div>}
            {progress.includes('theory') && <p className="success-note">✓ {t('Расчётная практика засчитана.', language)}</p>}
        </div>}

        {section === 'sim' && <div className="deposit-section-content">
            <div className="deposit-activity-heading"><div><h3>{t('Симулятор консультации', language)}</h3><p>{t('Выберите ответ клиенту, который учитывает его потребность и точно объясняет условия.', language)}</p></div>{!scenarioDone && <span className="pill">{t('Реплика', language)} {scenarioIndex + 1} / {depositScenarios.length}</span>}</div>
            {scenarioDone ? <div className="deposit-content-card deposit-sim-result"><h3>{t('Анализ консультации', language)} · {scorePercent}%</h3>
                {[[t('Правильность информации', language), scenarioScores[0]], [t('Полнота консультации', language), scenarioScores[1]], [t('Вежливость и профессионализм', language), scenarioScores[2]]].map(([label, score]) => <div className="deposit-score-row" key={label}><span>{label}</span><div className="deposit-score-track"><i style={{ width: `${score / (depositScenarios.length * 2) * 100}%` }} /></div><b>{score} / {depositScenarios.length * 2}</b></div>)}
                <p><b>{t('Умение выявить потребности:', language)}</b> {scenarioLog[0] === 2 ? t('отлично', language) : t('есть что улучшить', language)}</p><p><b>{t('Работа с возражениями:', language)}</b> {scenarioLog[1] === 2 ? t('отлично', language) : t('есть что улучшить', language)}</p>
                <button className="outline-btn" onClick={() => { setScenarioIndex(0); setScenarioScores([0, 0, 0]); setScenarioLog([]); setScenarioDone(false); }}>{t('Пройти заново', language)}</button>
            </div> : <div className="deposit-content-card"><small>{t('Клиентка Айгерим, 35 лет', language)}</small><blockquote>{activeScenario.customer}</blockquote><b>{t('Выберите ответ сотрудника:', language)}</b><div className="deposit-scenario-responses">{activeScenario.responses.map(response => <button key={response[0]} className="outline-btn" onClick={() => answerScenario(response)}>{response[0]}</button>)}</div></div>}
        </div>}

        {materialsReady && section === 'exam' && <div className="deposit-section-content"><p className="muted">{t('Итоговый экзамен · зачёт от 70%', language)}</p><ActivityQuiz title={t('Итоговый экзамен', language)} questions={depositFinalExam} pass={70} language={language} onResult={onAssessment} onPass={() => { if (!done) onFinish(); }} /></div>}

        <nav className="deposit-window-navigation" aria-label={t('Переход между разделами', language)}>
            <button className="deposit-window-button previous" disabled={!previousSection} onClick={() => previousSection && setSection(previousSection[0])}>
                <small>{t('Предыдущий раздел', language)}</small><b>← {previousSection ? t(previousSection[1], language) : t('Это начало маршрута', language)}</b>
            </button>
            <span className="deposit-window-position">{t('Раздел', language)} {sectionIndex + 1} / {sections.length}</span>
            <button className="deposit-window-button next" disabled={!nextSection || nextSectionLocked} onClick={() => nextSection && setSection(nextSection[0])}>
                <small>{t('Следующий раздел', language)}</small><b>{nextSection ? `${t(nextSection[1], language)} →` : t('Это последний раздел', language)}</b>
                {nextSectionLocked && <span className="deposit-window-hint">{t('Завершите четыре обязательных этапа, чтобы открыть экзамен.', language)}</span>}
            </button>
        </nav>
    </div></Localized>;
}
