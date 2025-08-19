import { useParams } from 'react-router';
import { DatePicker, Space, Checkbox, Flex, Divider, Button } from 'antd';
const { RangePicker } = DatePicker;
import { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import api from '../../../Utils/iamApi'; 
import { Toast } from 'primereact/toast';
import ResendButton from '../../../components/UI/ResendButton';
import dayjs from 'dayjs';
const HeaderStyle = {
	margin: '10px',
};
const Data = [
	{
		event_id: '6',
		type_name: 'Дневной стационар',
		method: 'CreateCase',
		set_date: '2022-01-01',
		exec_date: '2022-01-01',
		docs: [],
	},
	{
		event_id: '5',
		type_name: 'Дневной стационар',
		method: 'CreateCase',
		set_date: '2022-01-01',
		exec_date: '2022-01-01',
		docs: [
			{
				doc_oid: 'SMSV5',
				mdl_id: 100,
				action_id: 100,
				status_mdl: 'Успешно',
				status_remd: 'Успешно',
			},
			{
				doc_oid: 'SMSV5',
				mdl_id: 101,
				action_id: 101,
				status_mdl: 'Успешно',
				status_remd: 'Ошибка',
			},
		],
	},
	{
		event_id: '4',
		type_name: 'Дневной стационар',
		method: 'CreateCase',
		set_date: '2022-01-01',
		exec_date: '2022-01-01',
		docs: [
			{
				doc_oid: 'SMSV5',
				mdl_id: 100,
				action_id: 100,
				status_mdl: 'Успешно',
				status_remd: 'Успешно',
			},
			{
				doc_oid: 'SMSV5',
				mdl_id: 101,
				action_id: 101,
				status_mdl: 'Успешно',
				status_remd: 'Ошибка',
			},
		],
	},
	{
		event_id: '3',
		type_name: 'Дневной стационар',
		method: 'CreateCase',
		set_date: '2022-01-01',
		exec_date: '2022-01-01',
		docs: [
			{
				doc_oid: 'SMSV5',
				mdl_id: 100,
				action_id: 100,
				status_mdl: 'Успешно',
				status_remd: 'Успешно',
			},
			{
				doc_oid: 'SMSV5',
				mdl_id: 101,
				action_id: 101,
				status_mdl: 'Успешно',
				status_remd: 'Ошибка',
			},
		],
	},
	{
		event_id: '1',
		type_name: 'Дневной стационар',
		method: 'CreateCase',
		set_date: '2022-01-01',
		exec_date: '2022-01-01',
		docs: [
			{
				doc_oid: 'SMSV5',
				mdl_id: 100,
				action_id: 100,
				status_mdl: 'Успешно',
				status_remd: 'Успешно',
			},
			{
				doc_oid: 'SMSV5',
				mdl_id: 101,
				action_id: 101,
				status_mdl: 'Успешно',
				status_remd: 'Ошибка',
			},
		],
	},
	{
		event_id: '2',
		type_name: 'Диспансеризация',
		method: 'AddCase',
		set_date: '2023-01-01',
		exec_date: '2023-01-01',
		docs: [
			{
				doc_oid: 'SMSV5',
				mdl_id: 104,
				action_id: 105,
				status_mdl: 'Не сформирован документ',
				status_remd: 'Нет',
			},
			{
				doc_oid: 'SMSV5',
				mdl_id: 101,
				action_id: 101,
				status_mdl: 'Не сформирован документНе сформирован документНе сформирован документНе сформирован документНе сформирован документНе сформирован документНе сформирован документНе сформирован ',
				status_remd: 'Нет',
			},
		],
	},
];
const VimisMap = {
	PROF: 'Профилактика',
	AKINEO: 'АкиНео',
	ONKO: 'Онкология',
	SSZ: 'ССЗ',
};
const SingeVimisStat = () => {
	const { lpuName, typeName } = useParams();
	const decodedStatValue = decodeURIComponent(lpuName);
	const [isLoading, setIsLoading] = useState(false);
	const [payload, setPayload] = useState({
		begin_date: dayjs().subtract(1, 'month').format('YYYY-MM-DD'),
		end_date: dayjs().format('YYYY-MM-DD'),
		name: decodedStatValue,
		only_not_sended: false,
		vimis: [VimisMap[typeName]],
	});
	const getVimisStat = (payload) => {
		setIsLoading(true);
		api
			.post('/vimis/vimis-docs-info', payload, {
				timeout: 100000, // 30 секунд (в миллисекундах)
			})
			.then((response) => {
				setStat(response.data); // Сохраняем данные в состояние stat
			})
			.catch((error) => {
				console.error('Ошибка:', error);
				setStat([]); // Очищаем состояние в случае ошибки
			})
			.finally(() => {
				setIsLoading(false); // Выключаем загрузку в любом случае
			});
	};

	const [stat, setStat] = useState([]);

	useEffect(() => {
		getVimisStat(payload);
	}, [payload]);
	const onChange = (date, dateString) => {
		setPayload({ ...payload, begin_date: dayjs(date[0]).format('YYYY-MM-DD'), end_date: dayjs(date[1]).format('YYYY-MM-DD') });
		console.log(payload);
	};
	const allowExpansion = (rowData) => {
		return rowData.docs.length > 0;
	};
	const [expandedRows, setExpandedRows] = useState(null);
	const toast = useRef(null);
	const onRowExpand = (event) => {
		toast.current.show({ severity: 'info', summary: 'Документы получены', detail: event.data.event_id, life: 3000 });
	};

	const onRowCollapse = (event) => {
		toast.current.show({ severity: 'success', summary: 'Документы скрыты', detail: event.data.event_id, life: 3000 });
	};
	const rowExpansionTemplate = (data) => {
		return (
			<div style={{ padding: '20px' }}>
				<h4>Документы для случая - {data.event_id}</h4>
				<DataTable value={data.docs}>
					<Column field='doc_oid' header='Doc_oid' sortable></Column>
					<Column field='mdl_id' header='MedDocumentLog.id' sortable></Column>
					<Column field='action_id' header='Action.id' sortable></Column>
					<Column field='status_mdl' header='Статус МИС' sortable></Column>
					<Column field='status_remd' header='Статус РЭМД' sortable></Column>
					<Column field='send_date' header='Дата отправки' sortable></Column>
					<Column field='error' header='Ошибка' sortable></Column>
					<Column
						header='Переотправка'
						body={(rowData) => <ResendButton lpuName={decodedStatValue} doc={rowData} toast={toast} />}
					/>
				</DataTable>
			</div>
		);
	};
	return (
		<>
			<Divider>
				<h1 style={HeaderStyle}>
					Статистика по - {decodedStatValue}, нозология -{typeName}
				</h1>
			</Divider>
			<Flex vertical gap='middle' style={{ margin: '20px' }}>
				<RangePicker size='large' picker='month' onChange={onChange} value={[dayjs(payload.begin_date), dayjs(payload.end_date)]} />
				<Checkbox onChange={(e) => setPayload({ ...payload, only_not_sended: e.target.checked })}>Выбрать только случаи без ВИМИС</Checkbox>

				<Toast ref={toast} />
				<DataTable
					value={stat}
					expandedRows={expandedRows}
					onRowToggle={(e) => setExpandedRows(e.data)}
					onRowExpand={onRowExpand}
					onRowCollapse={onRowCollapse}
					rowExpansionTemplate={rowExpansionTemplate}
					dataKey='iemk_id'
					tableStyle={{ minWidth: '60rem' }}
					paginator
					rows={9}
					rowsPerPageOptions={[2, 5, 10, 15, 20, 25, 50, 100]}
					sortMode='multiple'
					removableSort
					loading={isLoading}
					paginatorTemplate='FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown'
					currentPageReportTemplate='Showing {first} to {last} of {totalRecords} products'
				>
					<Column expander={allowExpansion} style={{ width: '5rem' }} />
					<Column field='event_id' header='Event.id' sortable filter />
					<Column field='type_name' header='Тип события' sortable filter />
					<Column field='set_date' header='setDate' sortable filter />
					<Column field='exec_date' header='execDate' sortable filter />
					<Column field='sms' header='Выгружено на ИАМ' sortable filter />
					<Column field='date' header='Дата выгрузки' sortable filter />
				</DataTable>
			</Flex>
		</>
	);
};
export default SingeVimisStat;
