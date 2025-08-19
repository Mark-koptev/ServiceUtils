import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Row, Col, Slider, Input, Button, Divider, Card, Progress, Flex } from 'antd';
import DraggableResizableWindow from '../../../components/UI/DraggableResizableModal';
import api from '../../../Utils/iamApi';
const conicColors = {
	'0%': '#d06868',
	'10%': '#d07468',
	'20%': '#d07868',
	'30%': '#d07d68',
	'40%': '#d09268',
	'50%': '#d0ba68',
	'60%': '#c4d068',
	'70%': '#d0bd68',
	'80%': '#95d068',
	'90%': '#68d090',
	'100%': '#68d090',
};
const HeaderStyle = {
	margin: '10px',
};
const Cell = ({ percent, lpuName, vimisType }) => {
	console.log(percent);
	return (
		<>
			<Link to={`${lpuName}/type/${vimisType}`}>
				<Flex justify='center' align='center' vertical>
					<Progress
						type='dashboard'
						percent={percent.percent_cum}
						strokeColor={conicColors}
						format={() => (percent.percent_cum < 80 ? `${percent.percent_cum} %` : `${percent.percent_cum} ✔`)}
						size={110}
					/>
					{percent.sum_fact_cum}/{percent.sum_plan_cum}
				</Flex>
			</Link>
		</>
	);
};
const VimisStat = () => {
	const [stat, setStat] = useState([]);
	const [filteredStat, setFilteredStat] = useState([]);
	useEffect(() => {
		api
			.get('/vimis/percent-vimis-info')
			.then((response) => {
				setStat(response.data);
				setFilteredStat(response.data);
			})
			.catch((error) => console.error('Ошибка:', error));
	}, []);
	const handleSearchChange = (e) => {
		if (!e.target.value.trim()) {
			// Если фильтр пустой, возвращаем все данные
			setFilteredStat(stat);
			return;
		}
		setFilteredStat(stat.filter((item) => item.name.toLowerCase().includes(e.target.value.toLowerCase())));
	};
	return (
		<>
			<Divider>
				<h1 style={HeaderStyle}>Статистика по ВИМИС</h1>
			</Divider>
			<Input placeholder='Поиск' style={{ width: '30%', margin: '20px', fontSize: '20px' }} onChange={handleSearchChange} />
			<Row justify='space-around' align='middle'>
				<Col span={4} style={{ position: 'relative', top: 0 }}>
					<Flex justify='center'>
						<h2>ЛПУ</h2>
					</Flex>
				</Col>
				<Col span={5}>
					<Flex justify='center'>
						<h2>Акинео</h2>
					</Flex>
				</Col>
				<Col span={5}>
					<Flex justify='center'>
						<h2>Профилактика</h2>
					</Flex>
				</Col>
				<Col span={5}>
					<Flex justify='center'>
						<h2>Онкология</h2>
					</Flex>
				</Col>
				<Col span={5}>
					<Flex justify='center'>
						<h2>ССЗ</h2>
					</Flex>
				</Col>

				{filteredStat.map((row, idx) => (
					<>
						<Divider />
						<Col span={4} key={idx + 'Col'}>
							<Flex justify='center' key={idx + 'Flex'}>
								<Button color='cyan' variant='solid' size='large'>
									{row.name}
								</Button>
							</Flex>
						</Col>
						<Col span={5}>
							<Flex justify='center' key={idx + 'Flex'}>
								<Cell percent={row.AKINEO} vimisType={'akineo'} lpuName={row.name} />
							</Flex>
						</Col>
						<Col span={5}>
							<Flex justify='center' key={idx + 'Flex'}>
								<Cell percent={row.PROF} vimisType={'prof'} lpuName={row.name} />
							</Flex>
						</Col>
						<Col span={5}>
							<Flex justify='center' key={idx + 'Flex'}>
								<Cell percent={row.ONKO} vimisType={'onko'} lpuName={row.name} />
							</Flex>
						</Col>
						<Col span={5}>
							<Flex justify='center' key={idx + 'Flex'}>
								<Cell percent={row.SSZ} vimisType={'ssz'} lpuName={row.name} />
							</Flex>
						</Col>
					</>
				))}
			</Row>
		</>
	);
};
export default VimisStat;
