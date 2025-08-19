import { Route, Routes } from 'react-router';
import NotAuthorized from '../pages/Result/NotAuthorized';
import NotFound from '../pages/Result/NotFound';
import Home from '../pages/Result/Home';
import { Space, Input, Button } from 'antd';
import DraggableResizableWindow from '../components/UI/DraggableResizableModal.jsx';

import VimisStat from '../pages/Documents/Vimis/VimisStat.jsx';
import SingeVimisStat from '../pages/Documents/Vimis/SingeVimisStat.jsx';

import EpicrisisStat from '../pages/Documents/Epicrisis/EpicrisisStat.jsx';
import SingleEpicrisisStat from '../pages/Documents/Epicrisis/SingleEpicrisisStat.jsx';

import CheckValidationPage from '../pages/Documents/SEMD/CheckValidationPage.jsx';

import DoctorPortalPage from '../pages/IEMK/DoctorPortal.jsx'; 

import Account from '../pages/Account.jsx';

import KittenOfTheDay from '../pages/Documents/KittenOfTheDay.jsx'; 

const TestInput = () => <Input placeholder='Basic usage' />;
const Router = () => {
	return (
		<Routes>
			<Route path='/' element={<Home />} />
			<Route path='/notAuthorized' element={<NotAuthorized />} />

			<Route path='/vimis/stat' element={<VimisStat />} />
			<Route path='/vimis/stat/:lpuName/type/:typeName' element={<SingeVimisStat />} />

			<Route path='/epicrisis/stat' element={<EpicrisisStat />} />
			<Route path='/epicrisis/stat/:lpuName' element={<SingleEpicrisisStat />} />

			<Route path='/semd/validation' element={<CheckValidationPage />} />

			<Route path='/iemk/doctor_portal' element={<DoctorPortalPage />} />

			<Route path='/cats' element={<KittenOfTheDay />} />

			<Route path='/settings/Account' element={<Account />} />
			<Route path='*' element={<NotFound />} />
		</Routes>
	);
};
export default Router;
