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

export function PrivacyPolicyTextContent() {
	const { t, i18n } = useTranslation();
	const isRu = i18n.language.startsWith('ru');

	return (
		<>
			<h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{t('legalPolicy.title')}</h1>
			<p className="mt-2 text-sm text-slate-500 dark:text-slate-500">{t('legalPolicy.updated')}</p>

			{isRu ? (
				<div className="mt-8 flex flex-col gap-5">
					<Section title="1. Общие положения">
						<p>
							Настоящая политика описывает, как мессенджер <strong>Chatflow</strong> обрабатывает
							персональные данные и какие технические средства используются на сайте и в веб-приложении.
						</p>
						<p>
							Используя сервис, вы подтверждаете, что ознакомились с этим документом. Отдельный раздел
							настроек «Приватность» в приложении регулирует видимость профиля и сообщений между
							пользователями и не заменяет этот документ полностью.
						</p>
					</Section>

					<Section title="2. Какие данные обрабатываются">
						<p>
							Для работы аккаунта и чатов обрабатываются, в частности: идентификаторы пользователя и
							устройства, контактные и профильные данные, которые вы указываете сами, содержимое
							сообщений и вложений в объёме, необходимом для доставки, а также технические журналы (например,
							время запросов) для безопасности и стабильности сервиса.
						</p>
						<p>
							В режиме секретных чатов сообщения могут шифроваться на стороне клиента; подробности зависят
							от версии клиента и настроек. Сервис может хранить и передавать зашифрованные фрагменты так,
							как это предусмотрено архитектурой приложения.
						</p>
					</Section>

					<Section title="3. Файлы cookie и локальное хранилище">
						<p>
							Мы используем cookie и аналогичные технологии (например, localStorage) для входа в аккаунт,
							сохранения настроек интерфейса, ускорения загрузки отдельных данных и — только после вашего
							отдельного согласия в баннере — для обезличенной аналитики (например, Яндекс.Метрика), чтобы
							понимать нагрузку и качество работы продукта.
						</p>
						<p>
							Вы можете отказаться от аналитических cookie, выбрав «Только необходимые» в баннере;
							функциональность мессенджера при этом сохраняется.
						</p>
					</Section>

					<Section title="4. Передача и хранение">
						<p>
							Данные обрабатываются в инфраструктуре, на которой развёрнут Chatflow, и могут передаваться
							подрядчикам (хостинг, аналитика) в объёме, необходимом для оказания услуг. Сроки хранения
							определяются задачами сервиса, требованиями закона и вашими действиями (удаление аккаунта,
							выход из сессии и т.д.).
						</p>
					</Section>

					<Section title="5. Ваши действия">
						<p>
							Вы можете ограничивать видимость профиля и входящих сообщений в настройках приватности,
							завершать сессии на других устройствах и обращаться в поддержку по вопросам данных.
						</p>
					</Section>

					<Section title="6. Изменения">
						<p>
							Мы можем обновлять этот документ; актуальная версия всегда доступна по адресу{' '}
							<code className="rounded bg-slate-100 px-1 py-0.5 text-xs dark:bg-slate-800">
								/privacy-policy
							</code>
							. Продолжение использования сервиса после публикации изменений означает согласие с
							обновлённой редакцией, если иное не предусмотрено законом.
						</p>
					</Section>
				</div>
			) : (
				<div className="mt-8 flex flex-col gap-5">
					<Section title="1. General">
						<p>
							This policy describes how the <strong>Chatflow</strong> messenger processes personal data and
							which technical means are used in the web application.
						</p>
					</Section>
					<Section title="2. Data we process">
						<p>
							We process account identifiers, profile and contact data you provide, message content as
							needed for delivery, and technical logs for reliability and security. Secret chats may use
							client-side encryption depending on the client version.
						</p>
					</Section>
					<Section title="3. Cookies & storage">
						<p>
							We use cookies and local storage for authentication, UI preferences, selective caching, and
							— only if you accept analytics in the banner — privacy-friendly traffic analytics (e.g.
							Yandex Metrica).
						</p>
					</Section>
					<Section title="4. Sharing">
						<p>
							Data is processed on Chatflow infrastructure and may be shared with subprocessors (hosting,
							analytics) as required to operate the service.
						</p>
					</Section>
					<Section title="5. Your choices">
						<p>
							You can adjust privacy settings in the app, revoke sessions, and contact support regarding your
							data.
						</p>
					</Section>
					<Section title="6. Updates">
						<p>We may update this document; the current version is published at /privacy-policy.</p>
					</Section>
				</div>
			)}
		</>
	);
}
