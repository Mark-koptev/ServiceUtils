import { AppstoreOutlined, MailOutlined, SettingOutlined, CameraOutlined, MedicineBoxOutlined } from '@ant-design/icons';
import { Menu } from 'antd';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';

import Default from '../Settings/Default';

const items = [
	{
		key: 'documents',
		label: 'Документы',
		icon: <MailOutlined />,
		children: [
			{
				key: 'vimis_stat',
				label: 'Статистика по ВИМИС',
				url: '/vimis/stat',
			},
			{
				key: 'epicrisis_stat',
				label: 'Статистика по Эпикризам',
				url: '/epicrisis/stat',
			},
			// {
			// 	key: 'event_stat',
			// 	label: 'Информация по случаю',
			// 	url: '/event/stat',
			// },

			{
				key: 'semd',
				label: 'СЭМД',
				// type: 'group',
				children: [
					// {
					// 	key: 'semd_send',
					// 	label: 'Отправка',
					// 	url: '/semd/send',
					// },
					// {
					// 	key: 'semd_stat',
					// 	label: 'Статистика по ЛПУ',
					// 	url: '/semd/stat',
					// },
					{
						key: 'semd_validation',
						label: 'Проверка валидации',
						url: '/semd/validation',
					},
				],
			},
		],
	},
	{
		type: 'divider',
	},
    {
		key: 'iemk',
		label: 'ИЭМК',
		icon: <MedicineBoxOutlined />,
		children: [
			{
				key: 'doctor_portal',
				label: 'Портал врача',
				url: '/iemk/doctor_portal',
			},
		],
	},
	// {
	// 	type: 'divider',
	// },
	// {
	// 	key: 'sub2',
	// 	label: 'Navigation Two',
	// 	icon: <AppstoreOutlined />,
	// 	children: [
	// 		{
	// 			key: '5',
	// 			label: 'Option 5',
	// 		},
	// 		{
	// 			key: '6',
	// 			label: 'Option 6',
	// 		},
	// 		{
	// 			key: 'sub3',
	// 			label: 'Submenu',
	// 			children: [
	// 				{
	// 					key: '7',
	// 					label: 'Option 7',
	// 				},
	// 				{
	// 					key: '8',
	// 					label: 'Option 8',
	// 				},
	// 			],
	// 		},
	// 	],
	// },
	{
		type: 'divider',
	},

	{
		key: 'settings',
		label: 'Настройки',
		type: 'group',
		children: [
			{
				key: 'settings_default',
				label: 'Умолчания',
				url: '/settings/default',
				icon: <SettingOutlined />,
			},
			{
				key: 'cats',
				label: 'Котенок дня',
				url: '/cats',
				icon: <CameraOutlined />,
			},
			{
				key: 'settings_account',
				label: 'Аккаунт',
				url: '/settings/account',
			},
			{
				key: 'enjoy',
				label: 'Проверь удачу',
				url: '/settings/account',
			},
		],
	},
];
const findItemByKey = (items, targetKey) => {
	for (const item of items) {
		// Если текущий элемент имеет искомый ключ, возвращаем его
		if (item.key === targetKey) {
			return item;
		}

		// Если у элемента есть вложенные элементы (children), рекурсивно ищем в них
		if (item.children && item.children.length > 0) {
			const foundInChildren = findItemByKey(item.children, targetKey);
			if (foundInChildren) {
				return foundInChildren;
			}
		}
	}

	// Если ничего не найдено, возвращаем null
	return null;
};
const NavigationMenu = () => {
	const navigate = useNavigate();

	const [isDefaultModalOpen, setIsDefaultModalOpen] = useState(false);

	const onClick = (e) => {
		const item = findItemByKey(items, e.key);

		switch (e.key) {
			case 'settings_default':
				setIsDefaultModalOpen(true);
				break;
			case 'login':
				setIsLoginModalOpen(true);
				break;
			default:
				if (item && item.url) {
					navigate(item.url);
				}
				break;
		}
	};

	return (
		<>
			<h2 style={{ textAlign: 'center' }}>IEMK Management</h2>
			<Menu onClick={onClick} style={{}} defaultSelectedKeys={['1']} defaultOpenKeys={['sub1']} mode='inline' items={items} />
			<Default isModalOpen={isDefaultModalOpen} setIsModalOpen={setIsDefaultModalOpen}></Default>
		</>
	);
};
export default NavigationMenu;
