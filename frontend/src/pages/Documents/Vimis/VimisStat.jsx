import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { Divider, Button } from 'antd';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import api from '../../../Utils/iamApi'; 

const HeaderStyle = {
	margin: '10px',
};

const VimisStat = () => {
	const [stat, setStat] = useState([]);
	const [selectedCell, setSelectedCell] = useState(null);

	const [vimis, setVimis] = useState(null);
	useEffect(() => {
		api
			.get('/vimis/percent-vimis-info')
			.then((response) => {
				setStat(response.data);
			})
			.catch((error) => console.error('Ошибка:', error));
	}, []);
	const handelCellSelected = (cell) => {
		setSelectedCell(cell.value);
		if (cell.value.field != 'name') {
			setVimis({ lpu: cell.value.rowData.name, vimis: cell.value.field });
		} else {
			setVimis(null);
		}
	};
	const ONKORating = (rowData) => {
		return <RatingTemplate percent={rowData.ONKO} />;
	};
	const AKINEORating = (rowData) => {
		return <RatingTemplate percent={rowData.AKINEO} />;
	};
	const PROFRating = (rowData) => {
		return <RatingTemplate percent={rowData.PROF} />;
	};
	const SSZRating = (rowData) => {
		return <RatingTemplate percent={rowData.SSZ} />;
	};
	const RatingTemplate = ({ percent }) => {
		if (percent == 0) return <div>{percent}</div>;
		let style = { color: 'green' };
		if (percent < 80) style = { color: 'red' };
		return <div style={style}>{percent}</div>;
	};

	return (
		<>
			<Divider>
				<h1 style={HeaderStyle}>Статистика по ВИМИС</h1>
			</Divider>

			<div style={{ margin: '10px' }}>
				{vimis && (
					<Link to={`${vimis.lpu}/type/${vimis.vimis}`}>
						<Button style={{ marginBottom: '10px' }} type='dashed'>
							Перейти к {vimis.lpu} {vimis.vimis}
						</Button>
					</Link>
				)}
				<DataTable
					value={stat}
					showGridlines
					size={'small'}
					paginator
					rows={10}
					rowsPerPageOptions={[5, 10, 15, 20, 25, 50, 100]}
					tableStyle={{ minWidth: '50rem' }}
					cellSelection
					selectionMode='single'
					selection={selectedCell}
					onSelectionChange={handelCellSelected}
					sortMode='multiple'
					removableSort
					metaKeySelection={true}
					loading={stat.length == 0}
				>
					<Column field='name' filter sortable header='ЛПУ'></Column>
					<Column field='PROF' filter sortable header='Профилактика' body={PROFRating}></Column>
					<Column field='ONKO' filter sortable header='Онкология' body={ONKORating}></Column>
					<Column field='SSZ' filter sortable header='ССЗ' body={SSZRating}></Column>
					<Column field='AKINEO' filter sortable header='Акинео' body={AKINEORating}></Column>
				</DataTable>
			</div>
		</>
	);
};
export default VimisStat;
