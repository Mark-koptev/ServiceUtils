import { useParams } from 'react-router';
import { DatePicker, Flex, Divider, Select, Space } from 'antd';
const { RangePicker } = DatePicker;
import { useState, useEffect, useRef } from 'react';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import api from '../../../Utils/iamApi';
import { Toast } from 'primereact/toast';
import dayjs from 'dayjs';
import ResendButton from '../../../components/UI/ResendButton';

const HeaderStyle = {
	margin: '10px',
};

const SingleEpicrisisStat = () => {
	const { lpuName } = useParams();
	const decodedLpuName = decodeURIComponent(lpuName);
	const [isLoading, setIsLoading] = useState(false);
	const [stat, setStat] = useState([]);
	const [expandedRows, setExpandedRows] = useState(null);
	const toast = useRef(null);

	const [payload, setPayload] = useState({
		begin_date: dayjs().subtract(1, 'month').format('YYYY-MM-DD'),
		end_date: dayjs().format('YYYY-MM-DD'),
		name: decodedLpuName,
		case_type: undefined,
	});

	const getEpicrisisStat = (currentPayload) => {
		setIsLoading(true);
		api
			.post('/epicrisis/docs-info', currentPayload, { timeout: 30000 })
			.then((response) => {
				setStat(response.data);
			})
			.catch((error) => {
				console.error('Ошибка:', error);
				setStat([]);
			})
			.finally(() => {
				setIsLoading(false);
			});
	};

	useEffect(() => {
		getEpicrisisStat(payload);
	}, [payload]);

	const onDateChange = (dates, dateStrings) => {
		if (dates) {
			setPayload({ ...payload, begin_date: dateStrings[0], end_date: dateStrings[1] });
		} else {
			setPayload({
				...payload,
				begin_date: dayjs().subtract(1, 'month').format('YYYY-MM-DD'),
				end_date: dayjs().format('YYYY-MM-DD'),
			});
		}
	};

	const handleCaseTypeChange = (value) => {
		setPayload({ ...payload, case_type: value === null ? undefined : value });
	};

	const allowExpansion = (rowData) => {
		return rowData.docs_info && rowData.docs_info.length > 0;
	};

	const onRowExpand = (event) => {
		toast.current.show({ severity: 'info', summary: 'Документы загружены', detail: `Случай: ${event.data.mis_id}`, life: 3000 });
	};

	const onRowCollapse = (event) => {};

	const rowExpansionTemplate = (data) => {
		return (
			<div style={{ padding: '20px' }}>
				<h4>Документы для случая - {data.mis_id}</h4>
				<DataTable value={data.docs_info}>
					<Column field='doc_oid' header='Doc_oid' sortable></Column>
					<Column field='mdl_id' header='MedDocumentLog.id' sortable></Column>
					<Column field='action_id' header='Action.id' sortable></Column>
					<Column field='status_mdl' header='Статус МИС' sortable></Column>
					<Column field='status_remd' header='Статус РЭМД' sortable></Column>
					<Column field='send_date' header='Дата отправки' sortable></Column>
					<Column field='error' header='Ошибка' sortable></Column>
					<Column
						header='Переотправка'
						body={(rowData) => <ResendButton lpuName={decodedLpuName} doc={rowData} toast={toast} />}
					/>
				</DataTable>
			</div>
		);
	};

	return (
		<>
			<Divider>
				<h1 style={HeaderStyle}>Детализация по эпикризам - {decodedLpuName}</h1>
			</Divider>
			<Flex vertical gap='middle' style={{ margin: '20px' }}>
				<Space wrap>
					<RangePicker size='large' onChange={onDateChange} value={[dayjs(payload.begin_date), dayjs(payload.end_date)]} />
					<Select
						size='large'
						placeholder='Выберите тип случая'
						style={{ width: 220 }}
						onChange={handleCaseTypeChange}
						allowClear
						defaultValue={undefined}
					>
						<Select.Option value={undefined}>Все типы</Select.Option>
						<Select.Option value='Амбулаторный'>Амбулаторный</Select.Option>
						<Select.Option value='Стационарный'>Стационарный</Select.Option>
					</Select>
				</Space>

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
					rows={10}
					rowsPerPageOptions={[10, 15, 20, 50, 100]}
					sortMode='multiple'
					removableSort
					loading={isLoading}
					paginatorTemplate='FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown'
					currentPageReportTemplate='Показано с {first} по {last} из {totalRecords} записей'
				>
					<Column expander={allowExpansion} style={{ width: '5rem' }} />
					<Column field='mis_id' header='ID случая в МИС' sortable filter />
					<Column field='case_type' header='Тип случая' sortable filter />
					<Column field='history_number' header='№ истории' sortable filter />
					<Column field='open_date' header='Дата открытия' sortable filter />
					<Column field='close_date' header='Дата закрытия' sortable filter />
					<Column field='regiz_docs' header='Передано в РЕГИЗ' sortable filter />
					<Column field='remd_docs' header='Передано в РЭМД' sortable filter />
				</DataTable>
			</Flex>
		</>
	);
};
export default SingleEpicrisisStat;