import React from 'react';
import { Flex, Space, Splitter, Typography } from 'antd';
import NavigationMenu from './../Menu/NavigationMenu';
import Router from '../../Router/Router';
const SplitPage = () => (
	<Splitter
		style={{
			margin: 0,
			padding: 0,
			height: '100vh',
			// boxShadow: '0 0 10px rgba(0, 0, 0, 0.1)',
		}}
	>
		<Splitter.Panel defaultSize='15%' min='10%' max='90%'>
			<NavigationMenu />
		</Splitter.Panel>
		<Splitter.Panel>
			<Router />
		</Splitter.Panel>
	</Splitter>
);
export default SplitPage;
