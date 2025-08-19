import React, { useState, useEffect, useRef } from 'react';
import { Button, Card, Col, Divider, Flex, Input, Row, Alert, Typography, Spin, Tag, Select, Checkbox } from 'antd';
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';
import { Toast } from 'primereact/toast';

import api from '../../../Utils/iamApi';
import Default from '../../../components/Settings/Default';
import CodeBlock from '../../../components/UI/CodeBlock';

const { Title, Text } = Typography;
const { TextArea } = Input;



const fieldMappings = {
	event_id: 'Номер обращения',
	action_id: 'Номер документа',
	client_id: 'Идентификатор пациента',
	person_id: 'Идентификатор врача',
	doc_oid: 'Идентификатор типа документа',
	template_id: 'Идентификатор шаблона печати',
};

const getSystemFieldName = (name) => {
	const lowerName = name.toLowerCase();
	if (fieldMappings[lowerName]) {
		return lowerName;
	}
	const systemName = Object.keys(fieldMappings).find(
		(key) => fieldMappings[key].toLowerCase() === lowerName
	);
	return systemName || lowerName;
};

const getErrorMessage = (error) => {
	if (error.response?.data?.detail) {
		const detail = error.response.data.detail;
		if (Array.isArray(detail) && detail.length > 0 && detail[0].msg) {
			return `Ошибка валидации: ${detail[0].msg} (поле: ${detail[0].loc.join(' -> ')})`;
		}
		if (typeof detail === 'string') {
			return detail;
		}
	}
	return error.message || 'Произошла неизвестная ошибка.';
};

const jsonToString = (json, format, useSystemNames, lineByLine) => {
    if (!json) return '';
    const parts = [];
    
    // Определяем разделитель в зависимости от формата
    let separator = ': ';
    if (format === 'human_readable_arrow' || format === 'system_arrow') {
        separator = ' -> ';
    } else if (format === 'human_readable_colon' || format === 'system_colon') {
        separator = ': ';
    }
    
    const joiner = lineByLine ? ',\n' : ', ';
    const keysOrder = ['event_id', 'action_id', 'client_id', 'person_id', 'doc_oid', 'template_id'];

    keysOrder.forEach((key) => {
        if (json[key] !== undefined) {
            const displayName = useSystemNames ? key : fieldMappings[key] || key;
            const displayValue = json[key] === null ? 'null' : json[key];
            parts.push(`${displayName}${separator}${displayValue}`);
        }
    });
    return parts.join(joiner);
};


const CheckValidationPage = () => {
	const [defaultLpu, setDefaultLpu] = useState(null);
	const [isDefaultModalOpen, setIsDefaultModalOpen] = useState(false);
	const [eventIdsInput, setEventIdsInput] = useState('');
	const [loadingFirst, setLoadingFirst] = useState(false);
	const [firstResult, setFirstResult] = useState([]);
	const [errorFirst, setErrorFirst] = useState('');
	const [selectedRow, setSelectedRow] = useState(null);
	const [loadingSecond, setLoadingSecond] = useState(false);
	const [secondResult, setSecondResult] = useState(null);
	const [errorSecond, setErrorSecond] = useState('');
	const [linkInput, setLinkInput] = useState('');
	const [stringFormat, setStringFormat] = useState('human_readable:');
	const [isManualEdit, setIsManualEdit] = useState(false);
	const [textAreaRows, setTextAreaRows] = useState(2);
	const [isLineByLine, setIsLineByLine] = useState(false);

	const toast = useRef(null);
	const paramsCardRef = useRef(null);
	const resultCardRef = useRef(null);

	useEffect(() => {
		if (isManualEdit) return;
	
		if (selectedRow) {
			const useSystemNames = stringFormat.includes('system');
			const generatedString = jsonToString(selectedRow, stringFormat, useSystemNames, isLineByLine);
			setLinkInput(generatedString);
			setTextAreaRows(isLineByLine ? 6 : 2);
		} else {
			setLinkInput('');
			setTextAreaRows(2);
		}
	}, [selectedRow, stringFormat, isLineByLine, isManualEdit]);

	useEffect(() => {
		const savedLpuString = localStorage.getItem('defaultLpu');
		if (savedLpuString) {
			try {
				setDefaultLpu(JSON.parse(savedLpuString));
			} catch (e) {
				console.error('Ошибка парсинга ЛПУ по умолчанию:', e);
				localStorage.removeItem('defaultLpu');
			}
		}
	}, [isDefaultModalOpen]);

	const handleFirstRequest = async () => {
		setErrorFirst('');
		setFirstResult([]);
		setSelectedRow(null);
		setSecondResult(null);
		setErrorSecond('');
		setLinkInput('');
		if (!defaultLpu || !defaultLpu.db_name) {
			setErrorFirst('ЛПУ по умолчанию не выбрано. Пожалуйста, выберите его в настройках.');
			toast.current.show({ severity: 'warn', summary: 'Внимание', detail: 'ЛПУ не выбрано.', life: 3000 });
			return;
		}
		const event_list = eventIdsInput.split(',').map((id) => id.trim()).filter((id) => id);
		if (event_list.length === 0) {
			setErrorFirst('Пожалуйста, введите хотя бы один event.id.');
			return;
		}
		setLoadingFirst(true);
		try {
			const url = `/semd/${defaultLpu.db_name}/data-by-events`;
			const response = await api.post(url, event_list);
			const processedData = response.data.map((item, index) => ({
				...item,
				uniqueRowKey: `${item.event_id}-${item.action_id}-${item.template_id}-${index}`,
			}));
			setFirstResult(processedData);
			if (response.data.length === 0) {
				toast.current.show({ severity: 'info', summary: 'Информация', detail: 'По указанным ID ничего не найдено.', life: 3000 });
			}
		} catch (error) {
			const errorMessage = getErrorMessage(error);
			setErrorFirst(errorMessage);
			console.error('Ошибка первого API:', error);
		} finally {
			setLoadingFirst(false);
		}
	};

	const handleSecondRequest = async () => {
		if (!selectedRow || !defaultLpu || !defaultLpu.db_name) return;
		setErrorSecond('');
		setSecondResult(null);
		const requestData = {
			event_id: selectedRow.event_id,
			action_id: selectedRow.action_id,
			client_id: selectedRow.client_id,
			person_id: selectedRow.person_id,
			doc_oid: selectedRow.doc_oid,
			template_id: selectedRow.template_id,
		};
		setLoadingSecond(true);
		try {
			const url = `/semd/${defaultLpu.db_name}/form`;
			const response = await api.post(url, requestData);
			setSecondResult(response.data);
			setTimeout(() => {
				resultCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}, 100);
		} catch (error) {
			const errorMessage = getErrorMessage(error);
			setErrorSecond(errorMessage);
			console.error('Ошибка второго API:', error);
		} finally {
			setLoadingSecond(false);
		}
	};

	const handleCopy = (textToCopy, successMessage) => {
		if (!textToCopy) return;
		navigator.clipboard.writeText(textToCopy).then(() => {
			toast.current.show({ severity: 'success', summary: 'Успешно', detail: successMessage, life: 3000 });
		}, (err) => {
			console.error('Ошибка копирования: ', err);
			toast.current.show({ severity: 'error', summary: 'Ошибка', detail: 'Не удалось скопировать.', life: 3000 });
		});
	};
    
	const handleRowSelect = (e) => {
		setIsManualEdit(false);
		setSelectedRow(e.value);
		setSecondResult(null);
		setErrorSecond('');
		setTimeout(() => {
			paramsCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}, 100);
	};
    
	const urlToJSON = (str) => {
		const result = {};
		let processedStr = str.replace(/"/g, '').replace(/'/g, '').replace(/,|$/g, '$$$').replace(/:(?!\/)/g, '=>');
		const regex = /([^=><$]+?)\s*(?:->|=>|=)\s*([^$]+)/g;
		let match;

		while ((match = regex.exec(processedStr)) !== null) {
			const key = getSystemFieldName(match[1].trim());
			let value = match[2].trim();

			if (key === 'doc_oid') {
				// doc_oid всегда строка
				result[key] = value === 'null' ? null : value;
			} else {
				const numValue = parseInt(value, 10);
				if (isNaN(numValue) || String(numValue) !== value) {
					if (key === 'template_id' && value) {
						result[key] = value;
					} else {
						result[key] = 0;
					}
				} else {
					// Иначе это число
					result[key] = numValue;
				}
			}
		}
		return result;
	};
    
	const handleLinkInputChange = (e) => {
		setIsManualEdit(true);
		const inputText = e.target.value;
		setLinkInput(inputText);

		const defaultParams = {
			event_id: 0,
			action_id: 0,
			client_id: 0,
			person_id: 0,
			doc_oid: '',
			template_id: 0,
		};

		const parsedArgs = urlToJSON(inputText);
		const newSelectedRow = { ...defaultParams, ...parsedArgs };
		setSelectedRow(newSelectedRow);

		if (!selectedRow) {
			setTimeout(() => {
				paramsCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}, 100);
		}
	};

	const getCleanParamsForCopy = () => {
		if (!selectedRow) return {};
		return {
			event_id: selectedRow.event_id || 0,
			action_id: selectedRow.action_id || 0,
			client_id: selectedRow.client_id || 0,
			person_id: selectedRow.person_id || 0,
			doc_oid: selectedRow.doc_oid || '',
			template_id: selectedRow.template_id || 0,
		};
	};

	return (
		<div style={{ padding: '24px' }}>
			<Toast ref={toast} />
			<Default isModalOpen={isDefaultModalOpen} setIsModalOpen={setIsDefaultModalOpen} />
			<Title level={2}>Проверка валидации СЭМД</Title>
			<Divider />

			<Card title='Параметры запроса' style={{ marginBottom: '24px' }}>
				<Row gutter={[16, 16]} align='bottom'>
					<Col xs={24} md={12} lg={4}>
						<Text strong>ЛПУ</Text>
						<div onClick={() => setIsDefaultModalOpen(true)} style={{ cursor: 'pointer' }}>
							<Input value={defaultLpu ? defaultLpu.name : 'Нажмите для выбора ЛПУ...'} readOnly />
						</div>
					</Col>
					<Col xs={24} md={12} lg={16}>
						<Text strong>Event ID (через запятую):</Text>
						<TextArea rows={1} value={eventIdsInput} onChange={(e) => setEventIdsInput(e.target.value)} placeholder='Например: 12345, 67890' />
					</Col>
					<Col xs={24} lg={4}>
						<Button type='primary' onClick={handleFirstRequest} loading={loadingFirst} block>
							Найти данные
						</Button>
					</Col>
				</Row>
				{errorFirst && <Alert message={errorFirst} type='error' showIcon style={{ marginTop: '16px' }} />}
			</Card>

			{loadingFirst && <Flex justify='center'><Spin size='large' /></Flex>}
			
			{firstResult.length > 0 && (
				<Card title='Результат проверки' style={{ marginBottom: '24px' }}>
					<p>Нажмите на строку для авто-заполнения или смените формат для перегенерации.</p>
					<DataTable
						value={firstResult}
						selectionMode='single'
						selection={selectedRow}
						onSelectionChange={handleRowSelect}
						dataKey='uniqueRowKey'
						removableSort
						sortMode='multiple'
						tableStyle={{ minWidth: '50rem' }}
						paginator
						rows={10}
						rowsPerPageOptions={[5, 10, 25, 50]}
						paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink CurrentPageReport RowsPerPageDropdown"
						currentPageReportTemplate="Показано с {first} по {last} из {totalRecords} записей"
					>
						<Column field='event_id' header='Event ID' sortable filter />
						<Column field='type_name' header='Тип' sortable filter />
						<Column field='semd' header='СЭМД' sortable filter />
						<Column field='date' header='Дата' body={(rowData) => new Date(rowData.date).toLocaleDateString()} sortable />
						<Column field='person' header='Исполнитель' sortable filter />
						<Column field='doc_oid' header='Doc OID' sortable />
					</DataTable>
				</Card>
			)}

			<Card title="Парсер / Генератор строки параметров" style={{ marginBottom: '24px' }}>
				<Flex gap="middle" align="center" wrap="wrap">
					<Text>Формат генерации:</Text>
					<Select
						value={stringFormat}
						onChange={(value) => {
							setIsManualEdit(false);
							setStringFormat(value);
						}}
						style={{ width: 280 }}
					>
						<Select.Option value="human_readable_colon">Полные названия (k: v)</Select.Option>
						<Select.Option value="human_readable_arrow">Полные названия (k -{'>'} v)</Select.Option>
						<Select.Option value="system_colon">Системные имена (k: v)</Select.Option>
						<Select.Option value="system_arrow">Системные имена (k -{'>'} v)</Select.Option>
					</Select>
					<Checkbox
						checked={isLineByLine}
						onChange={(e) => {
							setIsManualEdit(false);
							setIsLineByLine(e.target.checked);
						}}
					>
						Построчно
					</Checkbox>
				</Flex>
				<TextArea
					rows={textAreaRows}
					value={linkInput}
					onChange={handleLinkInputChange}
					placeholder="Выберите строку или введите параметры вручную. Например: Номер Документа: 12345, event_id: abc (станет 0)"
					style={{ marginTop: '16px' }}
				/>
			</Card>

			{selectedRow && (
				<div ref={paramsCardRef}>
					<Card title={`Параметры для формирования СЭМД`}>
						<CodeBlock
							language="json"
							copyTooltip="Копировать параметры как JSON"
							code={JSON.stringify(getCleanParamsForCopy(), null, 2)}
							onCopy={() => handleCopy(JSON.stringify(getCleanParamsForCopy(), null, 2), 'Параметры (JSON) скопированы!')}
						/>
						<Flex gap="small" wrap="wrap" style={{ marginTop: '16px' }}>
							<Button type='primary' onClick={handleSecondRequest} loading={loadingSecond}>
								Сформировать СЭМД
							</Button>
						</Flex>
						{loadingSecond && <Flex justify='center' style={{ marginTop: '16px' }}><Spin /></Flex>}
						{errorSecond && <Alert message={errorSecond} type='error' showIcon style={{ marginTop: '16px' }} />}
						{secondResult && (
							<div style={{ marginTop: '20px' }} ref={resultCardRef}>
								<Title level={4}>Результат формирования</Title>
								<Card>
									<p><Text strong>Результат валидации (valid): </Text><Tag color={secondResult.valid === 'true' || secondResult.valid === 'True' || secondResult.valid === true ? 'success' : 'error'} style={{ fontSize: '14px' }}>{String(secondResult.valid)}</Tag></p>
									<p><Text strong>Сообщение об ошибке (err):</Text> <Text code>{secondResult.err || 'Нет'}</Text></p>
									<p><Text strong>Traceback:</Text> <Text code>{secondResult.traceback || 'Нет'}</Text></p>
									<Title level={5} style={{ marginTop: '16px' }}>XML Документ:</Title>
									<CodeBlock language="xml" copyTooltip="Копировать XML" code={secondResult.document} onCopy={() => handleCopy(secondResult.document, 'XML-документ скопирован!')} />
									<Title level={5} style={{ marginTop: '16px' }}>SQL Запрос:</Title>
									<CodeBlock language="sql" copyTooltip="Копировать SQL" code={secondResult.sql_query} onCopy={() => handleCopy(secondResult.sql_query, 'SQL-запрос скопирован!')} />
								</Card>
							</div>
						)}
					</Card>
				</div>
			)}
		</div>
	);
};

export default CheckValidationPage;