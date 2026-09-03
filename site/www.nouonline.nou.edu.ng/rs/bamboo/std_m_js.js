function _(el) {
    return document.getElementById(el)
}

// Toggles the mobile "Menu" dropdown (#m_menu_div). On the live site this
// panel's visibility was flipped server-side on each std_sections form post
// (see lib_js top_menu_no=0); this capture has no backend to do that, so the
// Menu button is wired to a plain client-side show/hide instead.
function toggle_mobile_menu() {
    var m = _('m_menu_div');
    m.style.display = (m.style.display === 'flex') ? 'none' : 'flex';
    return false;
}

//mm no.,
function lib_js(a, b, c, d) {
    if (a == '' && b == '' && d == 'welcome_student') {
        std_sections.request_id.value = '';
    }

    if (a == '' && b == '' && d == 'student_login_page') {
        std_sections.logout.value = '1';
    }

    if (d == 'make-payment') {
        std_sections.request_id.value = '';
        std_sections.amount.value = '';
    }

    if (b == 'pay_convocation_gown') {
        std_sections.request_id.value = '1';
        std_sections.vDesc.value = 'Convocation Gown';
    }

    if (b == 'make_payment_des303') {
        std_sections.request_id.value = '1';
        std_sections.vDesc.value = 'Make payment for DES303 certificate';
    }

    if (b == 'semester_registration') {
        //std_sections.reg_sem.value='1';
    }

    std_sections.top_menu_no.value = a;
    std_sections.side_menu_no.value = b;
    std_sections.target = c;
    std_sections.action = d;
    if (a == 6) {
        //std_sections.action='https://mylearningspace.nouedu2.net/';
        std_sections.action = 'https://elearn.nou.edu.ng/';
    }

    if (c == '_self') {
        in_progress('1');
    }
    std_sections.submit();
    return false;
}



function pad(toPad, padChar, lenth) {
    if (toPad.toString().length < lenth) {
        return padChar + toPad.toString();
    } else {
        return toPad;
    }
}