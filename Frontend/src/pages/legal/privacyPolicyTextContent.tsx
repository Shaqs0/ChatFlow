import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';


function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/60">
			<h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h2>
			<div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{children}</div>
		</section>
	);
}

function SubHeading({ children }: { children: ReactNode }) {
	return (
		<p className="pt-2 text-sm font-semibold text-slate-800 dark:text-slate-200">{children}</p>
	);
}

function RussianPolicyBody() {
	return (
		<div className="mt-8 flex flex-col gap-5">
			<Section title="1. Основные понятия">
				<p>
					<strong>1.1. Сервис</strong> — сервис «ChatFlow», доступный Пользователю через приложение для
					мобильных устройств, персональные компьютеры и веб-версию в сети «Интернет» по адресу{' '}
					<a href={'https://chatflowonline.ru'} className="text-sky-600 underline underline-offset-2 dark:text-sky-400">
						{'https://chatflowonline.ru'}
					</a>
					, через который Пользователю предоставляется техническая возможность использования Приложения
					Разработчика в соответствующих разделах Сервиса.
				</p>
				<p>
					<strong>1.2. Разработчик</strong> — лицо, разместившее Приложение на Сервисе. Юридическая, контактная и
					иная информация о Разработчике указана в соответствующем разделе Приложения.
				</p>
				<p>
					<strong>1.3. Приложение</strong> — программное обеспечение, размещённое Разработчиком на Сервисе на
					условиях Правил платформы.
				</p>
				<p>
					<strong>1.4. Пользователь</strong> — пользователь Приложения, также являющийся зарегистрированным в
					установленном порядке пользователем Сервиса.
				</p>
				<p>
					<strong>1.5. Политика</strong> — настоящая типовая политика конфиденциальности.
				</p>
			</Section>

			<Section title="2. Общие положения">
				<p>
					<strong>2.1.</strong> Настоящая Политика является официальным документом Разработчика и определяет
					порядок обработки и защиты информации о физических лицах, использующих Приложение. Настоящая Политика
					не распространяет своё действие на Разработчиков, которые опубликовали и применяют свой собственный
					документ, определяющий политику в отношении обработки персональных данных Пользователей, и/или условия
					обработки данных которых в рамках предоставления Приложения не совпадают с условиями Политики.
				</p>
				<p>
					<strong>2.2.</strong> Целью настоящей Политики является обеспечение надлежащей защиты информации о
					Пользователях, в том числе их персональных данных, от несанкционированного доступа и разглашения.
				</p>
				<p>
					<strong>2.3.</strong> Отношения, связанные со сбором, хранением и защитой информации о Пользователях
					при использовании Приложения регулируются настоящей Политикой, иными официальными документами
					Разработчиков и действующим российским законодательством.
				</p>
				<p>
					<strong>2.4.</strong> Действующая редакция Политики, являющаяся публичным документом, разработана
					Компанией и доступна любому пользователю сети Интернет при переходе по ссылке:{' '}
					<a href={'https://chatflowonline.ru/privacy-policy'} className="text-sky-600 underline underline-offset-2 dark:text-sky-400">
						{'https://chatflowonline.ru/privacy-policy'}
					</a>
					. Настоящая Политика может быть изменена Разработчиками в одностороннем порядке путём публикации
					изменений и/или новой редакции Политики по указанной выше ссылке. Любые изменения в Политике
					осуществляются Компанией самостоятельно и вступают в силу в день, следующий за днём публикации таких
					изменений.
				</p>
			</Section>

			<Section title="3. Цели обработки информации">
				<p>
					<strong>3.1.</strong> Разработчик осуществляет обработку информации о Пользователях, в том числе их
					персональных данных (далее — «Информация»), в целях исполнения соглашения по предоставлению
					функциональных возможностей Приложения.
				</p>
			</Section>

			<Section title="4. Состав обрабатываемой информации">
				<p>
					<strong>4.1.</strong> Разработчик может обрабатывать следующую Информацию о Пользователях в целях,
					указанных в пункте 3.1 Политики, необходимую для использования Приложения: имя, фамилия, короткое
					имя, фотография (-и) профиля («аватар»), описание в профиле Пользователя, идентификатор Пользователя
					на Сервисе.
				</p>
				<p>
					<strong>4.2.</strong> Разработчик может обрабатывать дополнительную Информацию в целях, указанных в
					пункте 3.1 Политики, необходимую для использования Приложения: номер телефона.
				</p>
				<p>
					<strong>4.3.</strong> Разработчик может обрабатывать иную Информацию в целях, указанных в пункте 3.1
					Политики, предоставленную Пользователем непосредственно Разработчику при запуске и/или использовании
					Приложения.
				</p>
			</Section>

			<Section title="5. Обработка персональных данных Пользователей">
				<p>
					<strong>5.1.</strong> Обработка персональных данных осуществляется на основе принципов: а)
					законности целей и способов обработки персональных данных и добросовестности; б) соответствия целей
					обработки персональных данных целям, заранее определённым и заявленным при сборе персональных данных,
					а также полномочиям Разработчиков; в) соответствия объёма и характера обрабатываемых персональных
					данных, способов обработки персональных данных целям обработки персональных данных; г) недопустимости
					объединения созданных для несовместимых между собой целей баз данных, содержащих персональные данные.
				</p>
				<p>
					Разработчик осуществляет обработку Информации путём сбора, записи, систематизации, накопления,
					хранения, уточнения (обновления, изменения), сопоставления, использования, блокирования, удаления и
					уничтожения Информации.
				</p>

				<SubHeading>5.1.1. Сбор персональных и иных данных</SubHeading>
				<p>
					Персональные данные Пользователя и информация, предусмотренная пунктом 4.1 настоящей Политики,
					передаются Разработчику Компанией исключительно с согласия Пользователя, предоставляемого в форме
					конклюдентного действия при первом запуске и/или использовании Приложения (в частности, при нажатии
					соответствующей кнопки (при её наличии).
				</p>
				<p>
					Персональные данные Пользователя и информация, предусмотренная пунктом 4.2 настоящей Политики,
					передаются Разработчику Компанией исключительно при условии получения отдельного согласия от
					Пользователя, предоставляемого им в форме совершения активных действий по предоставлению номера
					телефона при использовании Приложения, например, путём нажатия на специальную кнопку «Разрешить» или
					иную аналогичную кнопку в интерфейсе.
				</p>
				<p>
					Персональные данные Пользователя и информация, предусмотренная пунктом 4.3 настоящей Политики,
					собираются Разработчиком самостоятельно без участия Компании.
				</p>

				<SubHeading>5.1.2. Передача персональных данных</SubHeading>
				<p>
					Персональные данные Пользователей не передаются каким-либо третьим лицам, за исключением случаев,
					прямо предусмотренных настоящей Политикой. Предоставление персональных данных Пользователей по запросу
					государственных органов (органов местного самоуправления) осуществляется в порядке, предусмотренном
					законодательством.
				</p>

				<SubHeading>5.1.3. Хранение</SubHeading>
				<p>
					Хранение Информации Пользователя осуществляется до достижения цели обработки или до прекращения
					действия правовых оснований, а после — в течение необходимого и установленного действующим
					законодательством Российской Федерации срока.
				</p>
			</Section>

			<Section title="6. Права и обязанности Пользователей">
				<p>
					<strong>6.1.</strong> Пользователи вправе:
				</p>
				<p>
					<strong>6.1.1.</strong> на основании запроса получать от Разработчика информацию, касающуюся
					обработки его персональных данных;
				</p>
				<p>
					<strong>6.1.2.</strong> требовать от Разработчика уточнения персональных данных, их блокирования или
					уничтожения в случае, если такие данные являются неполными, устаревшими, недостоверными, незаконно
					полученными или не являются необходимыми для заявленной цели обработки;
				</p>
				<p>
					<strong>6.1.3.</strong> реализовывать иные права, предусмотренные действующим применимым
					законодательством.
				</p>
			</Section>

			<Section title="7. Меры по защите информации о Пользователях">
				<p>
					<strong>7.1.</strong> Разработчик принимает технические и организационно-правовые меры в целях
					обеспечения защиты персональных данных Пользователя от неправомерного или случайного доступа к ним,
					уничтожения, изменения, блокирования, копирования, распространения, а также от иных неправомерных
					действий. Описание соответствующих технических и организационно-правовых мер содержится в локальных
					нормативных актах Разработчика.
				</p>
			</Section>

			<Section title="8. Обращения Пользователей">
				<p>
					<strong>8.1.</strong> Сведения об обрабатываемой Разработчиком Информации, в том числе персональных
					данных Пользователя, в связи с использованием им Приложения, предоставляются Разработчиком
					Пользователю или его представителю при обращении (запросе).
				</p>
				<p>
					<strong>8.2.</strong> Запросы направляются в письменной форме по адресу места нахождения Разработчика
					или в иной форме, предусмотренной действующим законодательством Российской Федерации.
				</p>
			</Section>
		</div>
	);
}

function EnglishPolicySummary() {
	return (
		<div className="mt-8 flex flex-col gap-5">
			<p className="rounded-xl border border-amber-200/80 bg-amber-50/90 p-4 text-sm leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
				The complete binding privacy policy for ChatFlow is published in <strong>Russian</strong> (version of
				March&nbsp;25,&nbsp;2025) at{' '}
				<a href={'https://chatflowonline.ru'} className="font-medium text-sky-700 underline dark:text-sky-300">
					{'https://chatflowonline.ru'}
				</a>
				. The sections below are an informative English summary; in case of discrepancy, the Russian text
				prevails.
			</p>

			<Section title="1. Key definitions">
				<p>
					<strong>Service</strong> — the «ChatFlow» service available at{' '}
					<a href={'https://chatflowonline.ru/privacy-policy'} className="text-sky-600 underline dark:text-sky-400">
						{'https://chatflowonline.ru/privacy-policy'}
					</a>
					; <strong>Developer</strong> — the party operating the application on the Service;{' '}
					<strong>Application</strong> — the software offered by the Developer; <strong>User</strong> — a
					registered user of the Service who uses the Application; <strong>Policy</strong> — this privacy
					policy.
				</p>
			</Section>

			<Section title="2. General">
				<p>
					This Policy defines how information about individuals using the Application is processed and
					protected. It is governed by this Policy, other official Developer documents, and applicable law in
					the Russian Federation. Changes may be published at the URL above and take effect the day after
					publication unless otherwise required by law.
				</p>
			</Section>

			<Section title="3. Purposes of processing">
				<p>Information is processed to perform the agreement on providing the Application&apos;s functionality.</p>
			</Section>

			<Section title="4. Categories of information">
				<p>
					May include profile data (name, surname, short name, avatar(s), description, user ID on the
					Service), phone number where applicable, and other information you provide when using the Application.
				</p>
			</Section>

			<Section title="5. Processing of personal data">
				<p>
					Processing follows lawfulness, purpose limitation, data minimisation, and separation of databases
					for incompatible purposes. Operations include collection, storage, use, blocking, deletion, and
					destruction. Consent for categories under clauses 4.1–4.2 is obtained as described in the Russian
					policy; data under clause 4.3 may be collected directly by the Developer. Data is not sold to third
					parties except as stated in the Policy or required by law. Storage lasts until the purpose is met or
					legal grounds end, then for statutory retention periods.
				</p>
			</Section>

			<Section title="6. User rights">
				<p>
					Users may request information about processing, ask for rectification, blocking, or erasure where
					data are incomplete, inaccurate, unlawfully obtained, or excessive, and exercise other rights under
					applicable law.
				</p>
			</Section>

			<Section title="7. Security measures">
				<p>
					The Developer implements technical and organisational measures against unauthorised access,
					alteration, disclosure, or destruction of personal data, as further described in internal policies.
				</p>
			</Section>

			<Section title="8. Contact and requests">
				<p>
					Information about processing is provided upon request. Requests may be sent in writing to the
					Developer&apos;s legal address or in other forms provided by Russian law.
				</p>
			</Section>
		</div>
	);
}

export function PrivacyPolicyTextContent() {
	const { t, i18n } = useTranslation();
	const isRu = i18n.language.startsWith('ru');

	return (
		<>
			<h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t('legalPolicy.title')}</h1>
			<p className="mt-2 text-sm text-slate-500 dark:text-slate-500">{t('legalPolicy.updated')}</p>

			{isRu ? <RussianPolicyBody /> : <EnglishPolicySummary />}
		</>
	);
}
