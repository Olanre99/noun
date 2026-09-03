function _(el) {
    return document.getElementById(el)
}

// window.open() from a plain onclick is silently swallowed by popup blockers
// on some browsers (mobile Safari in particular, with no visible warning at
// all) even though it's fired directly from a real click. A synthetic click
// on a real <a target="_blank"> is treated as an ordinary link click and
// isn't blocked, so use that instead for anything that needs a new tab.
function open_new_tab(url) {
    var a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return false;
}

// Toggles the mobile "Menu" dropdown (#m_menu_div). On the live site this
// panel's visibility was flipped server-side on each std_sections form post
// (see lib_js top_menu_no=0); this capture has no backend to do that, so the
// Menu button is wired to a plain client-side show/hide instead.
//
// #home_menu_mobile (the standing "Register for the semester" link) sits
// right below the dropdown in the DOM and stays visible on its own, so it
// crowds the list the moment the dropdown opens. Hide it while open, restore
// it when closed, rather than leaving the two stacked at once.
function toggle_mobile_menu() {
    var m = _('m_menu_div');
    var open = m.style.display !== 'flex';
    m.style.display = open ? 'flex' : 'none';

    var reg = _('home_menu_mobile');
    if (reg) reg.style.display = open ? 'none' : 'block';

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