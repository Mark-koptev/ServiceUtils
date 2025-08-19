import React, { useState } from 'react';
import { Rnd } from 'react-rnd';
import { Button } from 'antd';
import { CloseOutlined } from '@ant-design/icons';

const DraggableResizableWindow = ({ visible, children }) => {
	const [isVisible, setIsVisible] = useState(visible);
	const [size, setSize] = useState({ width: 1400, height: 800 });
	const [position, setPosition] = useState({ x: 50, y: 50 });

	return (
		<div>
			{/* <button onClick={() => setIsVisible(true)} style={{ margin: 20, padding: 10 }}>
				Открыть окно
			</button> */}

			{isVisible && (
				<Rnd
					size={size}
					position={position}
					minWidth={200}
					minHeight={150}
					onDragStop={(e, d) => setPosition({ x: d.x, y: d.y })}
					onResizeStop={(e, direction, ref, delta, pos) => {
						setSize({
							width: parseInt(ref.style.width),
							height: parseInt(ref.style.height),
						});
						setPosition(pos);
					}}
					style={{
						border: '1px solid #cac8c8',
						borderRadius: 10,
						background: '#fafafa',
						boxShadow: '0 4px 8px rgba(0,0,0,0.1)',
						overflow: 'hidden',
						zIndex: 11,
					}}
					enableResizing={{
						bottom: true,
						right: true,
						bottomRight: true,
						bottomLeft: true,
						top: true,
						left: true,
						topRight: true,
						topLeft: true,
					}}
				>
					<div
						style={{
							width: '100%',
							height: '100%',
							display: 'flex',
							flexDirection: 'column',
						}}
					>
						<div
							style={{
								padding: 6,
								background: '#1677FF',
								cursor: 'move',
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'center',
								borderBottom: '1px solid #ddd',
								color: '#fff',

								fontFamily: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif, 'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'`,
							}}
						>
							<span style={{ paddingLeft: 8, fontSize: '16px' }}>Перетаскиваемое окно</span>

							<CloseOutlined style={{ padding: 8 }} onClick={() => setIsVisible(false)} />
						</div>

						<div
							style={{
								padding: '1px 20px',
								flexGrow: 1,
								overflow: 'auto',
							}}
						>
							<h3>Содержимое окна</h3>
							<p>Перетаскивайте за заголовок</p>
							<p>Изменяйте размер используя маркеры по краям</p>

							{children}
						</div>
						<div style={{ display: 'flex', justifyContent: 'flex-end', padding: 20 }}>
							<Button color='cyan' variant='solid' style={{ marginTop: 10 }}>
								Применить
							</Button>
						</div>
					</div>
				</Rnd>
			)}
		</div>
	);
};

export default DraggableResizableWindow;
