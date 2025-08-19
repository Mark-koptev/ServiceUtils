import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Divider, Button } from 'antd';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import api from '../../../Utils/iamApi';

const HeaderStyle = {
	margin: '10px',
};

const EpicrisisStat = () => {
	const [stat, setStat] = useState([]);
	const [selectedLpu, setSelectedLpu] = useState(null);
	const navigate = useNavigate();

	useEffect(() => {
		api
			.get('/epicrisis/percent-info', { timeout: 30000 })
			.then((response) => {
				setStat(response.data);
			})
			.catch((error) => console.error('Ошибка:', error));
	}, []);

	const handleLpuSelect = (e) => {
		const lpu = e.value;
		setSelectedLpu(lpu);
		if (lpu && lpu.name) {
			navigate(`/epicrisis/stat/${encodeURIComponent(lpu.name)}`);
		}
	};
	
	const percentBodyTemplate = (rowData, field) => {
        const percent = rowData[field];
        if (percent === null || percent === undefined) return 'N/A';
        
        let style = { color: 'green' };
        if (percent < 80) style = { color: 'red' };
        else if (percent < 95) style = { color: 'orange' };

        return <div style={style}>{percent} %</div>;
    };


	return (
		<>
			<Divider>
				<h1 style={HeaderStyle}>Статистика по Эпикризам</h1>
			</Divider>

			<div style={{ margin: '10px' }}>
				<DataTable
					value={stat}
					showGridlines
					size={'small'}
					paginator
					rows={15}
					rowsPerPageOptions={[10, 15, 25, 50, 100]}
					tableStyle={{ minWidth: '50rem' }}
					selectionMode='single'
					selection={selectedLpu}
					onSelectionChange={handleLpuSelect}
					dataKey="name"
					sortMode='multiple'
					removableSort
					loading={stat.length === 0}
				>
					<Column field='name' header='ЛПУ' sortable filter filterPlaceholder="Поиск по ЛПУ"></Column>
					<Column field='Амбулаторный' header='Амбулаторный (%)' sortable body={(rowData) => percentBodyTemplate(rowData, 'Амбулаторный')}></Column>
					<Column field='Стационарный' header='Стационарный (%)' sortable body={(rowData) => percentBodyTemplate(rowData, 'Стационарный')}></Column>
				</DataTable>
			</div>
		</>
	);
};
export default EpicrisisStat;