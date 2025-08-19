import React from 'react';
import { Button, Tooltip } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import SyntaxHighlighter from 'react-syntax-highlighter';
import { atomOneDark } from 'react-syntax-highlighter/dist/esm/styles/hljs';

const CodeBlock = ({ language, code, onCopy, copyTooltip = 'Копировать' }) => {
	const codeToShow = code || 'Содержимое отсутствует.';

	return (
		<div style={{ position: 'relative' }}>
			<Tooltip title={copyTooltip}>
				<Button
					shape="circle"
					icon={<CopyOutlined />}
					onClick={onCopy}
					disabled={!code}
					style={{
						position: 'absolute',
						top: '10px',
						right: '15px',
						zIndex: 10,
					}}
				/>
			</Tooltip>

			<div
				style={{
					maxHeight: '400px',
					overflowY: 'auto',
					borderRadius: '4px',
					background: '#282c34',
				}}
			>
				<SyntaxHighlighter
					language={language}
					style={atomOneDark}
					wrapLongLines={true}
					customStyle={{
					}}
				>
					{codeToShow}
				</SyntaxHighlighter>
			</div>
		</div>
	);
};

export default CodeBlock;